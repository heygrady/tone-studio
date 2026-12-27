# @heygrady/tone-core

Play sounds by name with Tone.js, without lost hits, clicks or clipping, and without a framework. If your app uses SolidJS, start with [`@heygrady/solid-tone`](../solid-tone/README.md) instead.

## Features

- **Play by name**: `play`, `hold` and `release` work from any event handler or game loop. They never throw.
- **Loads late**: Tone.js downloads and starts on the first key press, click or touch. The main entry never loads it.
- **No lost hits**: when every copy of a sound is busy, one fades out in a few milliseconds and plays the new hit.
- **No clicks, no clipping**: starts, stops and mutes are ramped, and the output has a hard ceiling.
- **Quiet when it should be**: held sounds pause while muted or in a hidden tab, and resume afterwards.

## Installation

```bash
yarn add @heygrady/tone-core
```

GitHub Packages asks for a token with `read:packages`, even to install. [How to set it up](../../development.md#install-the-packages-in-another-project).

## Usage

Build the sounds in a file of their own. Only this file loads Tone.js.

```ts
// sounds.ts
import { type AudioSession, registerPlayer } from '@heygrady/tone-core'
import {
  connectSession,
  createInstrumentControl,
  MembraneSynthNode,
  SafeOutputNode,
  SoundNode,
} from '@heygrady/tone-core/nodes'
import { getContext } from 'tone'

export function buildSounds(session: AudioSession) {
  // Answer a key press at once. Tone.js waits 0.1 seconds by default.
  getContext().lookAhead = 0.01

  const output = new SafeOutputNode().toDestination()
  const boom = new SoundNode({ duration: 0.2 }).connect(output)

  // Four copies, so that four hits can overlap.
  for (let copy = 0; copy < 4; copy++) {
    const voice = boom.addVoice()
    const drum = new MembraneSynthNode({ volume: -12, pitchDecay: 0.1 })
    drum.fall = { from: 600, to: 60 }
    drum.connect(voice.input)
    voice.addInstrument(createInstrumentControl(drum, { id: 'boom' }))
  }

  registerPlayer('boom', boom)
  connectSession(session)
}
```

Load them on the first gesture, and play them from events.

```ts
// main.ts
import { AudioSession, play } from '@heygrady/tone-core'

const session = new AudioSession({
  load: async () => {
    const { buildSounds } = await import('./sounds')
    buildSounds(session)
  },
  onError: (error) => console.warn('Audio is unavailable:', error),
})

document.querySelector('button')?.addEventListener('click', () => play('boom'))
```

`fall` sets the pitch a drum hit starts at and falls to, in Hz. Notes are names such as `'C1'` or numbers in Hz. MIDI numbers do not work: `24` means 24 Hz, not C1.

## API Overview

### `@heygrady/tone-core`

This entry does not load Tone.js.

- `play(id, { time, note, velocity })`: play a sound once. Does nothing while audio cannot be heard.
- `hold(id)`, `release(id)`: keep a sound going. Safe to call on every frame.
- `AudioSession`: loads and starts audio on the first gesture. `setMuted` silences everything.
- `registerPlayer(id, player)`: make a sound playable by name. Returns the function that removes it.
- `setAudible(audible)`: say whether sounds can be heard. `AudioSession` does this for you.

### `@heygrady/tone-core/nodes`

- **Sounds**: `SoundNode`, `VoicePool`
- **Instruments**: `MembraneSynthNode`, `MonoNoiseSynthNode`, `StealingPolySynth`, `createInstrumentControl`, `createSourceControl`
- **Output**: `SafeOutputNode`, `createCeiling`
- **Changing values without a click**: `safeRamp`, `withoutRamps`, `safeMute`, `safeSet`
- **Starting audio**: `connectSession`, `watchAudio`
- **Cleaning up**: `disposeNode`
- **Testing**: `renderOffline` returns the samples of a sound, without speakers. `renderChannels` does the same in stereo, or with more channels. In Node they need `node-web-audio-api`. `audioProbe` reports how long updates take.

[How a sound is played](docs/playback.md) explains the rules behind it.

## License

[MIT](LICENSE)
