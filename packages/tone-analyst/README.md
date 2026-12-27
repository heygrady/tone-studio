# @heygrady/tone-analyst

The `studio` command: it records music from a file. It is private to this repository, and only for Node.js.

It is a package of its own because of the audio engine for Node, which is big. A game that plays music live does not need it.

## Usage

Run `yarn build` once, and after every change to the code. Then, from the root of the repository:

```sh
yarn studio render library/sessions/one-bass.json
```

It writes `recordings/one-bass.wav`, or the file after `--out`. Git ignores `recordings`. A file is a session, and [`tone-session`](../tone-session/README.md#a-session) describes it.

| Exit code | Meaning |
| --- | --- |
| 0 | Done |
| 1 | The file is wrong. Each line says where |
| 2 | The command is not known |

## In a program

```ts
import '@heygrady/tone-analyst/webAudio'
import { toWav } from '@heygrady/tone-analyst'
import { record } from '@heygrady/tone-session'

const { mix, sampleRate } = await record(session)
const file = toWav(mix, sampleRate)
```

`webAudio` gives Tone.js an audio engine in Node, so it comes first. Start Node with `--conditions=browser`, because the server build of SolidJS does not react to anything.

## License

[MIT](../../LICENSE)
