# @heygrady/tone-math

Plain maths for music code: seeded random numbers, musical positions, easing and number helpers.

It has no audio, no Tone.js and no SolidJS. It is private to this repository. Until December 2026 it was called `tone-core`, a name that now belongs to the Tone.js package.

## Features

- **Seeded random numbers**: `Rng` gives the same sequence for the same seed.
- **Musical positions**: turn `"1:2:0"` into bars, beats and sixteenths, and back.
- **Numbers**: `lerp`, `clamp`, `normalize` and `remap`.
- **Easing**: named easing curves for ramps and fades.

## Installation

Use it from another package in this repository:

```json
"@heygrady/tone-math": "workspace:^"
```

## Usage

```ts
import { clamp, parsePosition, positionToSixteenths, Rng } from '@heygrady/tone-math'

const rng = new Rng('my-song')
const velocity = clamp(0.8 + rng.variant() * 0.1, 0, 1)

positionToSixteenths(parsePosition('1:2:0')) // 24
```

## API Overview

| Area | Exports |
| --- | --- |
| Random | `Rng`, `globalRng` |
| Position | `parsePosition`, `positionToString`, `positionToSixteenths`, `sixteenthsToPosition`, `noteValueToSixteenths` |
| 4/4 shortcuts | `bbsStringToStep`, `stepToBbsString`, `offsetBbs` |
| Numbers | `lerp`, `clamp`, `normalize`, `remap` |
| Easing | `getEasingFunction`, `applyEasing`, `EASING_PRESETS`, and each curve by name |

## License

[MIT](../../LICENSE)
