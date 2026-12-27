---
title: The older music code, and how to get back to it
status: parked
track: music
created: 2026-12-25
updated: 2026-12-26
---

Reopen: when another ticket needs a part of it.

The code that wrote music by itself was taken out when the packages were split. It is kept privately and is not in this repo, because some of its songs are modelled on existing recordings. Ideas are taken from it one by one.

| What there was | What became of it |
| --- | --- |
| Generators for bass, chords, arpeggios, melodies and drums | Replaced by the composer in [`tone-song`](../../../packages/tone-song/docs/composer.md) |
| Chord progressions and patterns | Two progressions and some grooves that belong to everybody were written anew in `tone-song`. Check each one before it is used: at least one well-known progression is wrong there |
| Sections and macros: how a song changes over time | Replaced by moods that move through a section |
| An app with a drum grid, a piano roll and a clip browser | An idea for [the editor app](../open/261226-studio-editor-app.md) |

To take over an idea:

- One at a time, for the ticket that needs it. The owner has the code.
- Write it anew. It is made for Solid 1 and the old packages.
- Put it where [the architecture](../../../docs/architecture.md) says: patterns and sheets in `tone-song`, theory in `tone-harmony` and `tone-rhythm`.
- Nothing that is modelled on a recording: no melodies, no arrangements, no titles.

## Done when

- [ ] Every idea is either taken over or no longer wanted.

## Log

- 2026-12-25: parked.
- 2026-12-26: corrected. This ticket said that the code is on a branch of this repo. It is not here on purpose.
- 2026-12-26: the sequencer that planned bars ahead is gone as well, with its transformers: swing, accent, legato, staccato, quantize, transpose, invert, humanize and an arpeggiator. They are in this repo at `d88a141`, in `packages/tone-sequencer/src/transformers`. The composer may want what they know. As plain functions on a clip, and not as components.
