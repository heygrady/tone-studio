# @heygrady/tone-mixer

Mix sounds in SolidJS: tracks, buses, sends, channel strips and device chains. It is private to this repository. To play sounds without a mixer, use [`@heygrady/solid-tone`](../solid-tone/README.md).

## Features

- **Tracks**: volume, pan, mute and solo, with sends to shared effects
- **Studio**: the state of the whole mixer, for a user interface to read and change
- **Devices**: an instrument and its effects as one unit, drum racks, and chords on copies of one instrument
- **Presets**: 84 instruments as plain data: 24 drums, 12 basses, 12 leads, 28 pads and 8 arps

It knows nothing about tempo. For clips and loops, add [`tone-sequencer`](../tone-sequencer/README.md).

## Installation

Add it to a package in this repository:

```json
"dependencies": { "@heygrady/tone-mixer": "workspace:^" }
```

## Usage

```tsx
import { Filter, Reverb, Synth } from '@heygrady/solid-tone/components'
import {
  ChannelStrip,
  ReturnTrack,
  Studio,
  Track,
} from '@heygrady/tone-mixer'

export const Mix = () => (
  <Studio masterVolume={-6}>
    <Reverb decay={2.5} wet={1}>
      <ReturnTrack id="space" />
    </Reverb>
    <Track id="lead">
      <Filter frequency={1200}>
        <Synth id="lead-synth" />
      </Filter>
      <ChannelStrip volume={-3} sends={{ space: -12 }} />
    </Track>
  </Studio>
)
```

An effect goes around what it works on: around the synth, or around the return track where the sends arrive. Beside it, it does nothing.

Mount a bus or a return track together with the tracks that send to it, or before them.

A preset is data. Turn it into constructor options with `getInstrumentOptions`.

```ts
import { getInstrumentOptions, kickMiami } from '@heygrady/tone-mixer/presets'

const options = getInstrumentOptions(kickMiami)
```

## API Overview

- **Routing**: `Track`, `Bus`, `Send`, `TrackRegistry`, `useTrackControl`
- **Studio**: `Studio`, `ChannelStrip`, `ReturnTrack`, `useStudio`, `useStudioState`, `useStudioActions`, `useAudioReady`
- **Devices**: `DeviceChain`, `DrumRack`, `DrumPad`, `VoiceAllocator`, `VoicePool`, `useDeviceChain`, `useDrumRack`
- **Presets** (`/presets`): the presets, `getPresetById`, `getPresetsByCategory`, `getInstrumentOptions`, `resolveMacro`, `validatePreset`. See [how to write one](docs/presets.md).

[How the mixer works](docs/mixer.md).

## License

[MIT](../../LICENSE)
