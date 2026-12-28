# @heygrady/tone-dj

Pure TypeScript generative DJ radio programming engine with zero `tone` or UI framework dependencies.

## Exports

- **Camelot harmonic mixing:** `KEY_CAMELOT`, `DEFAULT_HARMONIC_KEYS`, `formatCamelot`, `classifyHarmonicRelation`, `pickNextHarmonicKey`
- **Stations & arcs:** `DJ_STATION_IDS`, `DJ_STATIONS`, `getDjStation`
- **Live DJ controller & telemetry:** `createDj`, `createTelemetryEvent`, `DJ_TRANSITION_STYLES`

## Usage

```ts
import { createDj } from '@heygrady/tone-dj'

const dj = createDj({ station: 'synthwave-fm', seed: 'late-night' })
const snap = dj.snapshot()
console.log(snap.current.sheet.name, snap.current.camelot, snap.current.tempo)
```
