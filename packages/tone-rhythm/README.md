# @heygrady/tone-rhythm

Rhythm as plain functions: Euclidean rhythms, drum patterns, swing, accents and human timing. It is private to this repository.

It makes no sound. It works with steps: a bar has 16, counted from 0.

## Installation

Use it from another package in this repository:

```json
"@heygrady/tone-rhythm": "workspace:^"
```

## Usage

```ts
import { Rng } from '@heygrady/tone-math'
import {
  bjorklund,
  getSynthwaveVelocityCurve,
  gridFromPattern,
  humanizeVelocity,
  scaleProbabilityGrid,
  shouldTrigger,
} from '@heygrady/tone-rhythm'

// Three hits spread over eight steps, the "tresillo".
bjorklund(3, 8) // [true, false, false, true, false, false, true, false]

// How likely each step is: x always, a dot never, 5 half of the time.
const hats = gridFromPattern('x.5.x.5.x.5.x.5.')

// Fewer hits for a quiet part. The steps marked x stay.
const quiet = scaleProbabilityGrid(hats, 0.5)

// The same seed gives the same bar.
const rng = new Rng('my-song')
export const bar = quiet.flatMap((probability, step) =>
  shouldTrigger(probability, rng)
    ? {
        step,
        velocity: humanizeVelocity(
          getSynthwaveVelocityCurve(step),
          step,
          0.1,
          rng
        ),
      }
    : []
)
```

A probability of 0 or 1 is an anchor. Changing the density never moves it.

## API Overview

| Area | Main exports |
| --- | --- |
| Euclidean | `bjorklund`, `euclideanToRhythmSteps`, `rotateRhythm`, `EUCLIDEAN_PRESETS` |
| Probability | `gridFromPattern`, `shouldTrigger`, `shouldTriggerStep`, `interpolateGrids` |
| Density | `scaleProbabilityGrid`, `calculateGridDensity`, `getDensityForSection` |
| Accents | `getMetricStrength`, `isStrongBeat`, `isDownbeat`, `calculateSyncopation` |
| Velocity | `getSynthwaveVelocityCurve`, `humanizeVelocity`, `crescendo`, `decrescendo` |
| Length | `calculateGateTime`, `isGlideNote`, `GATE_MULTIPLIERS` |
| Human timing | `humanizeBar`, `maybeOmit`, `maybeGhostNote`, `getTimingOffset`, `HUMANIZATION_PRESETS` |
| Swing | `swingOffset`, `applySwing` |
| Patterns | `KICK_PATTERNS`, `SNARE_PATTERNS`, `HAT_PATTERNS`, `BASS_PATTERNS` and others, `PatternRegistry` finds the nearest one |
| Phrases | `getPhraseArcModulation`, `getRegionForBar`, `isFillWindow`, `getPhraseNumber` |
| Groove | `generateGrooveSkeleton`, `generateGrooveMatrix`, `applyGrooveToVelocity` |

## License

[MIT](../../LICENSE)
