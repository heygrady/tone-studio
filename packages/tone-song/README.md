# @heygrady/tone-song

The writing room of [the studio](../../docs/studio.md): song sheets and patterns as text, and a composer that turns them into notes. It is private to this repository.

It makes no sound and has no clock. What it gives are clips, which are plain data. The text is made for people and coding agents alike: one row for each voice, one sign for each step.

```text
pattern: drive-1
part: drums

bar 1   1e+a 2e+a 3e+a 4e+a
kick    X... X... X... X...
snare   .... X... .... X...
hat     ..x. ..x. ..x. ..x.
```

[The format](docs/format.md) is one page, short enough to be handed to an agent whole.

## Installation

Use it from another package in this repository:

```json
"@heygrady/tone-song": "workspace:^"
```

## Usage

```ts
import {
  compose,
  formatProblems,
  makeLibrary,
  outrun,
  readItems,
  sampleSheet,
  showSheet,
  writeItem,
} from '@heygrady/tone-song'

// The notes of the first four bars, one clip for each part.
export const clips = compose(sampleSheet, outrun, 'my-seed', { from: 0, to: 4 })

// What the song becomes, as text.
console.log(showSheet(sampleSheet, outrun))

// Read what somebody wrote, and say what is wrong with it.
const text = `progression: dusk-1
mode: minor
harmony: i | bVI | III | VII`
const { items, problems } = readItems(text, outrun)
console.log(formatProblems(problems, text))

// Put it on top of the library, and write it down again.
export const library = makeLibrary([...Object.values(outrun.patterns), ...items])
export const saved = items.map(writeItem)
```

## See what a text becomes

```sh
yarn workspace @heygrady/tone-song show                         # the sample song
yarn workspace @heygrady/tone-song show my-song.txt --seed 7    # your own, in another take
yarn workspace @heygrady/tone-song show my-song.txt --bars 9-12 # every note of some bars
```

Paths count from the root of the repo. It has the parts over the bars, the chords by name, and marks where the music varies and where the fills are. Problems come first, each with its line, what is wrong and what would be right.

## API Overview

| Area | Exports |
| --- | --- |
| Text | `readItems`, `writeItem`, `writeItems`, `formatProblems` |
| Library | `makeLibrary` |
| Notes | `compose`, `countBars`, `findBar`, `DRUM_NOTES`, `DRUM_VOICES`, `RANGES` |
| To look at | `showSheet` (the song), `showBars` (the notes), `readBack` (a pattern in words) |
| To play with | `outrun`, `sampleSheet`, and the same as text: `OUTRUN_TEXT`, `SAMPLE_TEXT` |
| Types | `Pattern`, `Progression`, `SongSheet`, `Section`, `Moods`, `Library`, `BarRange`, `Seed` and others |

[The composer](docs/composer.md) says how a note comes about, what the moods do, and what a player can count on.

## License

[MIT](../../LICENSE)
