# @heygrady/solid-tone

Declare sounds as SolidJS components, then play them by name. Start here if your app uses SolidJS. The playback itself is in [`@heygrady/tone-core`](../tone-core/README.md), which works without a framework.

## Features

- **Play by name**: `play`, `hold` and `release` work from any event handler or game loop. They never throw.
- **Loads late**: Tone.js downloads and starts on the first key press, click or touch.
- **No lost hits**: when every copy of a sound is busy, one fades out in a few milliseconds and plays the new hit.
- **No clicks, no clipping**: starts, stops and mutes are ramped, and the output has a hard ceiling.
- **Quiet when it should be**: held sounds pause while muted or in a hidden tab, and resume afterwards.

## Installation

```bash
yarn add @heygrady/solid-tone solid-js @solidjs/web
```

It needs Solid 2. GitHub Packages asks for a token with `read:packages`, even to install. [How to set it up](../../development.md#install-the-packages-in-another-project).

## Usage

Declare the sounds in a file of their own. Only this file needs Tone.js.

```tsx
// Sounds.tsx
import {
  Filter,
  MembraneSynth,
  NoiseSynth,
  Sound,
} from '@heygrady/solid-tone/components'

export default function Sounds() {
  return (
    <>
      <Sound id="explosion" duration={0.3}>
        {() => (
          <>
            <MembraneSynth
              fall={{ from: 440, to: 30 }}
              pitchDecay={0.2}
              volume={-10}
            />
            <NoiseSynth noise={{ type: 'pink' }} volume={-10} />
          </>
        )}
      </Sound>
      <Sound id="engine" voices={1}>
        {() => (
          <Filter type="lowpass" frequency={600}>
            <NoiseSynth
              envelope={{ attack: 0.05, sustain: 1, release: 0.3 }}
              volume={-10}
            />
          </Filter>
        )}
      </Sound>
    </>
  )
}
```

Mount them once, and play them from events.

```tsx
// App.tsx
import { hold, LazyAudio, play, release } from '@heygrady/solid-tone'
import { createSignal } from 'solid-js'

export function App() {
  const [muted, setMuted] = createSignal(false)

  return (
    <>
      <LazyAudio load={() => import('./Sounds')} muted={muted()} />
      <button onClick={() => play('explosion')}>Explode</button>
      <button onPointerDown={() => hold('engine')} onPointerUp={() => release('engine')}>
        Thrust
      </button>
      <button onClick={() => setMuted(!muted())}>Mute</button>
    </>
  )
}
```

`fall` sets the pitch a drum hit starts at and falls to, in Hz.

Props take values. To change a setting, read a signal where you use the component: `volume={volume()}`.

Notes are names such as `'C1'` or numbers in Hz. MIDI numbers do not work: `24` means 24 Hz, not C1.

## API Overview

### `@heygrady/solid-tone`

This entry does not load Tone.js.

- `LazyAudio`: loads and starts your sounds on the first gesture. `muted` silences everything. If audio fails, the page goes on in silence.
- `play(id, { time, note, velocity })`: play a sound once. Does nothing while audio cannot be heard.
- `hold(id)`, `release(id)`: keep a sound going. Safe to call on every frame.

### `@heygrady/solid-tone/components`

- **Sounds**: `Sound`, `SafeOutput`
- **Instruments**: `Synth`, `PolySynth`, `FMSynth`, `AMSynth`, `DuoSynth`, `MembraneSynth`, `MetalSynth`, `NoiseSynth`, `PluckSynth`, `Sampler`
- **Effects**: `Filter`, `EQ3`, `Reverb`, `FeedbackDelay`, `PingPongDelay`, `Distortion`, `Compressor`, `Limiter`, `Ceiling` and others
- **Sources**: `Oscillator`, `FatOscillator`, `PulseOscillator`, `PWMOscillator`, `Noise`, `Player`, `LFO`
- **Analysis**: `Analyser`, `Follower`, `Meter`, `Waveform`
- **Without `LazyAudio`** (put your own `<Errored>` around them): `AudioRoot`, `Destination`, `Channel`, `Gain`, `useStartAudio`, `useAudioStarted`, `useMasterVolume`, `useSetMasterVolume`
- **By ID**: `useInstrumentControl`, `useSourceControl`. Both take the ID as a function and return a function.
- **Testing**: `renderOffline` returns the samples of your components, without speakers. `renderChannels` does the same in stereo. In Node they need `node-web-audio-api`.

### `@heygrady/solid-tone/primitives`

For writing your own components: `createAudioNode`, `createInstrument`, `createSource`, `createAudioEffect`, the contexts they use, and the registries behind the hooks. [How to write a component](docs/components.md).

## Related Packages

- [`tone-mixer`](../tone-mixer/README.md): tracks, buses and sends
- [`tone-sequencer`](../tone-sequencer/README.md): clips, loops and the transport

## License

[MIT](LICENSE)
