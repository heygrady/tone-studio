# tone-studio

Sound for the browser, built on [Tone.js](https://tonejs.github.io). You describe a sound once, and then play it by name from any event. The packages take care of the hard parts: starting audio when the browser allows it, hits that overlap, clicks and clipping.

They were made for [Hexagonoids](https://hexagonoids.heygrady.com), an Asteroids game on a sphere. A mixer and a sequencer for music are built on the same base.

## Play a sound

With [SolidJS](https://www.solidjs.com), a sound is a component:

```tsx
// Sounds.tsx
import { MembraneSynth, Sound } from '@heygrady/solid-tone/components'

export default function Sounds() {
  return (
    <Sound id="shot" duration={0.15} voices={6}>
      {() => (
        <MembraneSynth
          fall={{ from: 600, to: 60 }}
          oscillator={{ type: 'square' }}
          volume={-12}
        />
      )}
    </Sound>
  )
}
```

Mount it once, then play it from any event:

```tsx
// App.tsx
import { LazyAudio, play } from '@heygrady/solid-tone'

export const App = () => (
  <>
    <LazyAudio load={() => import('./Sounds')} />
    <button onClick={() => play('shot')}>Fire</button>
  </>
)
```

Without SolidJS, [`tone-core`](packages/tone-core/README.md) does the same in plain TypeScript.

## What it takes care of

- **A fast page.** The page loads about 1 KB, besides SolidJS. Tone.js comes with the first click or key press, because browsers block sound until then.
- **Every hit is heard.** A sound has several voices. When all are busy, one fades out in 4 milliseconds and plays the new hit.
- **No clicks and no clipping.** Starts, stops and mutes are ramped, and a ceiling at the end rounds off peaks that are too loud.
- **A broken sound cannot break the page.** It is reported in the console, and the app goes on in silence.

The tests listen. They render real audio, sample by sample, and check that it starts on time, has the right pitch and does not click. [How that works](docs/testing.md).

## Packages

Published on GitHub Packages:

| Package | What it is for |
| --- | --- |
| [`@heygrady/solid-tone`](packages/solid-tone/README.md) | Sounds, instruments and effects as SolidJS components. Start here if you use SolidJS. |
| [`@heygrady/tone-core`](packages/tone-core/README.md) | Playing sounds by name, in plain Tone.js. Start here if you do not. |

There is also [an editor app](apps/studio/README.md): one bass so far, with keys to play it.

Only in this repository, for now:

| Package | What it is for |
| --- | --- |
| [`tone-session`](packages/tone-session/README.md) | The whole studio, plugged together from a file. Start here to make music |
| [`tone-analyst`](packages/tone-analyst/README.md) | The `studio` command: records music without speakers, and reports how it sounds |
| [`tone-mixer`](packages/tone-mixer/README.md) | The console: channels, groups, returns and a master. Also 84 instrument presets |
| [`tone-rack`](packages/tone-rack/README.md) | The live room: a drum machine and synths with four knobs each |
| [`tone-sequencer`](packages/tone-sequencer/README.md) | The control room: a clock, a sequencer and a keyboard. Notes on time |
| [`tone-song`](packages/tone-song/README.md) | Song sheets and patterns as text, and a composer that turns them into notes |
| [`tone-harmony`](packages/tone-harmony/README.md) | Scales, chords, voicings and voice leading |
| [`tone-rhythm`](packages/tone-rhythm/README.md) | Euclidean rhythms, drum patterns, swing and human timing |
| [`tone-midi`](packages/tone-midi/README.md) | MIDI note numbers, names, velocity curves, and clips as data |
| [`tone-math`](packages/tone-math/README.md) | Musical positions, easing and seeded random numbers |

[How they fit together](docs/architecture.md).

## Install

```bash
yarn add @heygrady/solid-tone solid-js @solidjs/web
```

GitHub Packages asks for a token with `read:packages`, even to install. [How to set it up](development.md#install-the-packages-in-another-project).

## Work on it

You need Node.js 24. Yarn is in the repository.

```bash
yarn          # install
yarn build    # build every package
yarn test     # run every test
yarn check    # format, lint and types
```

[development.md](development.md) covers setup, changes and releases. [AGENTS.md](AGENTS.md) has the rules for the code, for people and for coding agents. Open work is on the [board](.devnotes/board.md).

## License

[MIT](LICENSE)
