---
title: Endless music that flows between moods and styles
status: open
track: music
created: 2026-12-26
updated: 2026-12-26
---

The DJ. It knows a place, a slow number or two from the outside, and picks the next section, the moods and the way there. It changes the sheet at the start of a phrase and never in the middle.

Fluid is the point: it drifts and never jumps. A change of style takes minutes: first the moods come closer, then chords both styles have in common, then one part after the other changes hands. Tempo moves slowly.

Needs [261226-music-first-style](261226-music-first-style.md) and a second style.

## What is there

`startSong(sheets, library, seed)` in `tone-song`, explained in [the composer](../../../packages/tone-song/docs/composer.md): bars without end, several sheets that lead into each other, and moods from the game that count from the next phrase on. `@heygrady/tone-song/outrun` has the music as plain data for a browser.

## Next

1. **More music, so that it does not get dull.** There is one sheet of 64 bars, two and a half minutes, and about three patterns for each part. Goal: ten minutes without a loop that one notices. That needs about eight patterns for each part, and two or three more sheets in related keys at close tempos. The songs play in the order of their file names. After a change: `yarn workspace @heygrady/tone-song pack-music`.
2. **Listen.** Nobody has heard more than one round. The rules check notes, not taste.
3. **The DJ:** a change of style on the way, as described above. A song has its list of sheets from the start today. To lead somewhere else, `layOut` in `src/compose/findBar.ts` has to take a new list from a section on.

## Good to know

- **How it works.** `src/compose/findBar.ts` says which bar is where. `planPhrases.ts` decides once for each phrase what it plays, and remembers it. `composeBars.ts` makes the notes. `compose` and `startSong` use the same three, so there is one composer.
- **Why it remembers.** No pattern comes twice in a row, so each choice needs the one before. All plans are kept, a few hundred bytes for a phrase, so a bar that is asked for again is the same. Chords are worked out again when needed, and only the last four sections are kept.
- **Jumping far ahead** plans everything up to there, once: about 6 ms for 16,000 bars, which is more than ten hours.
- **Tension from the game also moves the chords,** and the section is voiced again. With the moods of the sheet, no voice moves by more than 4 half steps. With a new, random `tension` in every phrase it was 7 at most, in 20 takes of 256 bars. `variation` from the game leaves the inversions alone, because that gave jumps of 9.
- **The first sheet uses the seed itself,** and each other one the seed and its own name. So `compose` and `startSong` give the same notes for the first sheet, and two sheets do not make the same choices.
- **A test keeps the notes of one song** as a number (`gives the notes that it gave when this test was written`). If it fails, songs that people keep have changed.
- **Speed** for four bars: 0.2 ms in Node, 0.1 ms in Chromium with a worst case of 0.8 ms. The very first call takes 5 to 9 ms, so make it while the game loads.

## Done when

- [ ] Ten minutes play with at least one change of style, and nobody can point at the moment it changed.
- [ ] It does not repeat itself in a way that is noticed in 30 minutes.
- [ ] The same path gives the same music, so that a moment can be rendered again and judged.
- [ ] The owner has flown ten minutes with it.

## Log

- 2026-12-26: filed.
- 2026-12-26: endless bars, several sheets and moods from the game are built. More music waits: the game can start with one sheet.
- 2026-12-26: expanded `library/outrun` to 9–10 patterns per part (58 total), 12 progressions across minor/major/dorian/lydian, and 7 sheets (416 bars, ~16.3 min before looping) packed in `@heygrady/tone-song/outrun`. Added phrase-aligned `transitionTo`, `setSheets`, and `findSheet` to `startSong` with mid-section voice-leading and gradual cosine tempo glide.
