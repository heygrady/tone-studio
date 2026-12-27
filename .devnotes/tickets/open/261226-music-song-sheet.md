---
title: Song sheet, patterns and composer, in a text format that people and agents share
status: open
track: music
created: 2026-12-26
updated: 2026-12-26
---

The new package `tone-song`: plain data and functions, no Tone.js, no clock.

The format decides whether an agent can work at all. A list of 400 note objects cannot be read, compared or fixed by anybody. So a pattern is drawn as text, one row for each voice and one sign for each step, and the same text is what the app saves, what the agent writes and what it gets back:

```text
pattern: outrun-drive-1
bars: 1   steps: 16   in: chord

kick   x... x... x... x...
snare  .... X... .... X...
hat    ..o. ..o. ..o. ..oo

bass   1.1. 1.1. 1.1. 1.1'
```

- `x` hit, `X` loud, `o` soft, `.` nothing, `-` goes on
- `1 3 5 7` steps of the chord that is on, `'` an octave up, `,` an octave down

This was the proposal. What came out of it is in [the format](../../../packages/tone-song/docs/format.md). What an agent misreads in the first [sessions](261226-music-agent-sessions.md) gets changed.

A **sheet** is as short: style, key, tempo, seed, and one block for each section with bars, chords in numerals, the pattern of each part and the six moods. The music is generated, so a sheet does not say every note. The composer varies patterns by `variation` and `density`, puts in fills, and leads the voices from chord to chord.

`tone-harmony` and `tone-rhythm` have the theory. The parked code has 18 chord progressions and many patterns ([261225-music-parked-code](../parked/261225-music-parked-code.md)). Take what is right, and check it: at least one well-known progression is wrong there. Leave the songs that are modelled on a recording.

## Done when

- [x] Text to data and back gives the same text, for patterns and sheets.
- [x] A mistake is reported with its line, what is wrong and what would be right.
- [x] The same sheet, library and seed give the same clips, on any machine.
- [x] Bars 100 to 104 come out the same whether or not bars 0 to 99 were asked for.
- [x] One pattern plays right over major, minor, seventh and suspended chords, in every key, inside the range of its instrument.
- [x] `variation` at 0 repeats exactly.
- [ ] Another seed is heard as another take of the same song.

## Log

- 2026-12-26: filed.
- 2026-12-26: `tone-song` is built: the format, the composer, a small library, and a command that shows a composed song as text. Decisions about the format:
  - A row is always one bar, in four groups of four. More bars go below each other. Rows of 32 or 64 signs are where a language model loses count.
  - The line over the rows is the count of a drummer, `1e+a 2e+a 3e+a 4e+a`. It is a ruler, and every error names a step by it.
  - A pattern has one part. With drums and bass in one pattern, a sheet could not swap one of them.
  - Octaves and loud notes have their own rows under the notes. `1'` in the proposal is two signs for one step, and moves everything after it.
  - Numbers `8` and `9` are above the octave, so most lines need no octave row.
  - `~` is a slide. In the notes it is an overlap of half a step.
  - A remark is a line `note:`, which is kept as data. A `#` remark would be lost when the app saves.
- 2026-12-26: a decision about the composer: each choice has its own random number, made from the seed, section, part and step. A sequence of random numbers would change everything after a small edit, and an agent could not tell what its change did.
- 2026-12-26: first try of the format. Two smaller language models got the page and nothing else, and each wrote seven items and a sheet of 48 bars in one go. The reader found no mistake in either, which says nothing about how the music sounds. They hesitated about how long a lone `x` is, what a mark in `octave` covers, whether `.` is a rest, and whether a short pattern repeats. The page says all of it now, and has not been tried again since. They missed layers that come in within a section, moods that move within a section, and a fill in chosen places only.
- 2026-12-26: found on the way, and repaired: offbeat hats in `tone-rhythm` were on the sixteenths and not between the beats, and `tone-harmony` left out the last inversion of every chord with a seventh. Not repaired, because nothing uses them here: the dark phrases in `tone-harmony` write the same chord as `VI` in one place and as `bVI` in another.
- 2026-12-26: nobody has heard it yet. Two takes of the sample song share 91 to 94 of 100 notes, measured on 40 pairs of seeds. Whether that sounds like another take is for the ear, when the instruments can play a clip.
- 2026-12-26: a review found the format clear. What was missing was flow, and two seeds were too much alike. Decisions:
  - **A mood that moves** is `energy 0.3 to 0.8`, a straight line from the start of the section to its end. It arrives when the next section starts, so two sections join when their numbers do.
  - **Density is a share.** Notes on a beat and loud notes always play. The others stand in a line, eighths, sixteenths, soft ones, and `density` says how far along they play. Before, it had three jumps.
  - **A part that comes in later** is `lead: hook-1 bars 5 to 12`. Both numbers are always there and both bars play, so there is nothing to guess. The reader knows when somebody has counted from the start of the song, and says the right numbers.
  - **A choice** is a list, `fill: toms-1, snares-1`, and works for every part. The seed picks one for each phrase, never the same twice in a row.
  - **A repeat changes as a whole or not at all.** It keeps its first half, and does one thing in its second. Single notes that changed here and there were not heard as anything. So `variation` now says how many repeats change.
  - **Inversions:** the seed plays some rounds of the harmony in one of two others. The last chords of a round lead to whatever comes next, also over the border of two sections and back to the loop.
- 2026-12-26: second try of the format, for the new notation. Two smaller models got the page and a plan in plain words, such as "the bass comes in at bar 17 of the song". Both texts had no mistake, every part in the right bars, the fills only where they were wanted, and moods that join from section to section. The page now also says that `bars` is for all of a choice, and that `8` is allowed with `in: key`.
- 2026-12-26: two takes of the sample song now share about 75 of 100 notes, and 79 with `variation` at 0.3 everywhere (91 to 94 before). At 0 they share everything but the fills. No voice of a chord moves by more than four half steps, in any place of 20 takes. Whether that is heard as flow and as another take still needs ears.
- 2026-12-26: the library is in text files, and the tests have a song of their own.
