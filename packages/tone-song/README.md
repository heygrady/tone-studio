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
  findMoods,
  formatProblems,
  readItems,
  showSheet,
  writeItem,
} from '@heygrady/tone-song'
import { LIBRARY_FOLDER, readFolder } from '@heygrady/tone-song/files'

// The patterns, progressions and songs of a folder, and what is wrong with them.
const { library, sheets, problems } = readFolder(`${LIBRARY_FOLDER}/outrun`)
const [song] = sheets
if (!song) throw new Error(problems)

// The notes of the first four bars, one clip for each part.
export const clips = compose(song, library, 'my-seed', { from: 0, to: 4 })

// The six moods in the middle of the third bar, for the sound.
export const moods = findMoods(song, 2.5)

// What the song becomes, as text.
console.log(showSheet(song, library))

// Read what somebody wrote, and say what is wrong with it.
const text = `progression: dusk-1
mode: minor
harmony: i | bVI | III | VII`
const reading = readItems(text, library)
console.log(formatProblems(reading.problems, text))

// Write it down again.
export const saved = reading.items.map(writeItem)
```

Only `@heygrady/tone-song/files` needs Node. The rest runs anywhere.

## The library

The music is in text files, one for each part: `library/outrun/bass.txt`, `library/outrun/songs/sample-1.txt`. People, agents and the app write the same files. `readFolder` reads them in Node. A browser app imports one as text:

```ts
import bass from '@heygrady/tone-song/library/outrun/bass.txt?raw'
```

What is in `library/outrun` is only there to have something to play, and will be replaced. [`library/pairs`](library/pairs/README.md) has short pieces with and without a fault, for learning what a fault looks like.

## In a game

```ts
import { startSong } from '@heygrady/tone-song'
import { library, sheets } from '@heygrady/tone-song/outrun'

const song = startSong(sheets, library, 'a seed for each visit')

// The next bars, whenever the player needs them. They never end.
song.compose({ from: 0, to: 4 })

// The game may set moods. The notes follow with the next phrase.
song.compose({ from: 4, to: 8 }, { density: 0.9, tension: 0.7 })
```

`@heygrady/tone-song/outrun` needs no Node. After a change to `library/outrun`, run `yarn workspace @heygrady/tone-song pack-music`. A test fails if you forget.

## See what a text becomes

```sh
yarn workspace @heygrady/tone-song show                         # the sample song
yarn workspace @heygrady/tone-song show my-song.txt --seed 7    # your own, in another take
yarn workspace @heygrady/tone-song show my-song.txt --bars 9-12 # every note of some bars
```

A path is a file or a folder, and counts from the root of the repo. What is in it goes on top of `library/outrun`. The answer has the parts over the bars, the patterns that this take has, the chords by name, and marks where a repeat ends differently and where the fills are. Problems come first, each with its line, what is wrong and what would be right.

## API Overview

| Area | Exports |
| --- | --- |
| Text | `readItems`, `writeItem`, `writeItems`, `formatProblems` |
| Library | `makeLibrary` |
| Notes | `startSong` (never ends), `compose` (some bars of a sheet), `reinterpretSheet` (style transforms), `STYLES`, `countBars`, `findBar`, `RANGES` |
| Moods | `findMoods` |
| To look at | `showSheet` (the song), `showBars` (the notes), `readBack` (a pattern in words) |
| Music as plain data, in `@heygrady/tone-song/outrun` | `library`, `sheets` |
| Files, in `@heygrady/tone-song/files` | `readFolder`, `LIBRARY_FOLDER` |
| Types | `Pattern`, `Progression`, `SongSheet`, `Section`, `Layer`, `Moods`, `Ramp`, `Library`, `BarRange`, `Seed` and others |

[The composer](docs/composer.md) says how a note comes about, what the moods do, and what a player can count on.

## License

[MIT](../../LICENSE)
