---
title: The tape machine and the analyst, so that an agent can check what it made
status: open
track: studio
created: 2026-12-26
updated: 2026-12-26
---

An agent does not hear. It gets what a person hears as numbers, text and pictures, or it works blind. This is the "render and look" that a drawing tool has for free.

One command does all of it: `studio check <file> --out <folder>`. It writes:

| File | What |
| --- | --- |
| `mix.wav`, and one for each channel | For people, and for the analyst |
| `report.md` | Errors first, then what stands out, then a table: loudness, peaks, how much of the sound is low, middle and high, how wide it is, for the mix, each part and each section |
| `score.png` | All parts on one time line: notes, chords, sections, the moods and the loudness |
| `spectrum.png` | Which pitches sound when, so that mud, holes and harsh highs are seen |
| `before-after.png` | The same pictures beside the version before, if there is one |

**Errors** are what is broken in any style: a file that cannot be read, a note its instrument cannot play, bars that do not add up, a part that is silent though it has notes, clipping, a note that never ends. They exit with 1.

**Observations** are what may be wrong: notes that clash with the chord, bass and kick that hide each other, a section that is as loud as the one before though its energy is higher, two sections that are nearly the same. They never stop anything. Taste is not an error.

## Done when

- [ ] Two minutes of music are checked in less than 30 seconds, on two cores at most.
- [ ] For each error and each observation there is a test with a piece that has that fault, and with the same piece without it.
- [ ] Two runs on the same input give the same report.
- [ ] Recordings are written to a folder that git ignores, and old ones are cleaned up. They can always be rendered again.

## Log

- 2026-12-26: filed.
