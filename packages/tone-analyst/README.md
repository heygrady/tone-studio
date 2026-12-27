# @heygrady/tone-analyst

The `studio` command. It records music from a file and reports how it sounds, in numbers, text and pictures. So an agent that cannot hear can still check what it made. It is private to this repository, and only for Node.js.

It is a package of its own because of its tools, which are big: an audio engine for Node, and one that draws. A game that plays music live needs neither.

## Usage

Run `yarn build` once, and after every change to the code. Then, from the root of the repository:

```sh
yarn studio check library/sessions/one-bass.json     # record it, and report
yarn studio render library/sessions/one-bass.json    # only record it
yarn studio check packages/tone-song/library/outrun/songs/sample-1.txt
```

### Listening as an Agent

Audition any packed sheet in any style and rig in a single command (writes `mix.wav`, per-stem `.wav`s, `score.png`, `spectrum.png`, `report.md`, and `numbers.json`):

```sh
yarn studio check --sheet nightdrive-1 --style nightdrive --rig grid --bars 32
yarn studio audit --bars 16 --rig grid
```

A file is a session, which [`tone-session`](../tone-session/README.md#a-session) describes, or a song sheet in [the song format](../tone-song/docs/format.md). A sheet may use the patterns of `library/outrun`, and gets the rig of its style. `--seed <word>` plays another take of it, and `--bars <n>` only its first bars.

`check` prints the report and writes everything to `recordings/one-bass/`, or to the folder after `--out`:

| File | What |
| --- | --- |
| `report.md` | Errors first, then what stands out, then the numbers of the mix and of each part |
| `score.png` | All notes over time, and how loud the mix is |
| `spectrum.png` | Which pitches sound when. Its colours always mean the same level |
| `mix.wav`, and one for each part | For people |
| `numbers.json` | The numbers of the report |

`render` writes `recordings/one-bass.wav`, or the file after `--out`.

| Exit code | Meaning |
| --- | --- |
| 0 | Done, and no errors |
| 1 | There are errors. Each says where in the file it is |
| 2 | The command is not known |

**Two versions.** Check a file again after a change, and the last version moves to `before/`. The report then says what changed in brackets, and `before-after.png` shows both. The same version again changes nothing.

**Recordings are thrown away.** Git ignores `recordings/`. When it has more than 200 MB, the oldest things in it are deleted. Use `--out` for what should stay.

## Errors and observations

An **error** is broken in any style: a file that cannot be read, a note that its instrument cannot play, a note after the end of its clip, parts of different lengths, notes without an instrument, a group that is not there, a part that nobody hears, clipping, a sound that does not end.

An **observation** may be wrong, or just right: two notes at once for an instrument that plays one, a muted part, peaks that the ceiling rounds off, a mix that leans to one side. It never changes the exit code. Taste is not an error.

To add one, put it into `src/faults.ts`. Give it a test with a piece that has the fault, and with the same piece without it.

## In a program

```ts
import '@heygrady/tone-analyst/webAudio'
import { check } from '@heygrady/tone-analyst'

const { errors, observations, numbers, files } = await check('My song', data)
```

`webAudio` gives Tone.js an audio engine in Node, so it comes first. Start Node with `--conditions=browser`, because the server build of SolidJS does not react to anything.

`measure(sound, sampleRate)` works on any recording. Loudness is in LUFS, as in ITU-R BS.1770.

## License

[MIT](../../LICENSE)
