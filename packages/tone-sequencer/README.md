# @heygrady/tone-sequencer

Play notes on time in SolidJS: the transport, loops, clips, and transformers that change a clip's notes. It is private to this repository. To play single sounds from events, use [`@heygrady/solid-tone`](../solid-tone/README.md).

## Features

- **Transport**: tempo, swing, time signature and position, as signals
- **Clips**: notes for a range of bars, planned a few bars ahead
- **Transformers**: change the notes of a clip: transpose, quantize, swing, accent, arpeggiate and others
- **Live edits**: change a clip while it plays, and the next step already has the new notes

It does not mix. For tracks with volume and sends, add [`tone-mixer`](../tone-mixer/README.md).

## Installation

Add it to a package in this repository:

```json
"dependencies": { "@heygrady/tone-sequencer": "workspace:^" }
```

## Usage

The sequencer plays every instrument on the track around it. This example takes the track from `tone-mixer`.

```tsx
import { Synth } from '@heygrady/solid-tone/components'
import { Studio, Track } from '@heygrady/tone-mixer'
import {
  Clip,
  createGenerator,
  Sequencer,
  Swing,
  Transport,
  TransportProvider,
} from '@heygrady/tone-sequencer'

/** One note on every beat. */
const Pulse = () =>
  createGenerator(({ barStart, barEnd }) =>
    Array.from({ length: (barEnd - barStart) * 4 }, (_, beat) => ({
      pitch: 60,
      time: `${barStart + Math.floor(beat / 4)}:${beat % 4}:0`,
      duration: '8n',
      velocity: 0.8,
    }))
  )

export const Song = () => (
  <Studio>
    <TransportProvider>
      <Transport bpm={120} autoStart>
        <Track id="lead">
          <Synth id="lead-synth" />
          <Sequencer>
            <Clip>
              <Pulse />
              <Swing amount={0.2} />
            </Clip>
          </Sequencer>
        </Track>
      </Transport>
    </TransportProvider>
  </Studio>
)
```

Times are positions: bar, beat and sixteenth, counted from 0. Do not use seconds.

## API Overview

- **Transport**: `TransportProvider`, `Transport`, `Loop`, `useTransport`, `useBpm`, `useIsPlaying`, `useCurrentBar`, `useCurrentBeat`, `useTimeSignature`, `useOnBarChange`
- **Clips**: `Sequencer`, `Clip`, `StoreGenerator` with your own `EventStore`, `useSequencer`, `useClip`
- **Transformers**: `Accent`, `ArpTransformer`, `Filter`, `Humanize`, `Invert`, `Legato`, `Quantize`, `Staccato`, `Swing`, `Transpose`, `Velocity`
- **Your own**: `createGenerator`, `createTransformer`, `useTrack`

[How notes are planned](docs/planning.md), and what is known to be wrong.

## Development

`yarn workspace @heygrady/tone-sequencer test:e2e` plays a clip in a real browser. It is not part of `yarn test`.

## License

[MIT](../../LICENSE)
