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

The signs are a proposal. What an agent misreads in the first [sessions](261226-music-agent-sessions.md) gets changed.

A **sheet** is as short: style, key, tempo, seed, and one block for each section with bars, chords in numerals, the pattern of each part and the six moods. The music is generated, so a sheet does not say every note. The composer varies patterns by `variation` and `density`, puts in fills, and leads the voices from chord to chord.

`tone-harmony` and `tone-rhythm` have the theory. The parked code has 18 chord progressions and many patterns ([261225-music-parked-code](../parked/261225-music-parked-code.md)). Take what is right, and check it: at least one well-known progression is wrong there. Leave the songs that are modelled on a recording.

## Done when

- [ ] Text to data and back gives the same text, for patterns and sheets.
- [ ] A mistake is reported with its line, what is wrong and what would be right.
- [ ] The same sheet, library and seed give the same clips, on any machine.
- [ ] Bars 100 to 104 come out the same whether or not bars 0 to 99 were asked for.
- [ ] One pattern plays right over major, minor, seventh and suspended chords, in every key, inside the range of its instrument.
- [ ] Another seed is heard as another take of the same song. `variation` at 0 repeats exactly.

## Log

- 2026-12-26: filed.
