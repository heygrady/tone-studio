---
title: The older music code, and how to get back to it
status: parked
track: music
created: 2026-12-25
updated: 2026-12-26
---

Reopen: when another ticket needs a part of it.

The code that wrote music by itself was taken out when the packages were split. It is on the branch `parked/music-generation`, complete and as it was.

| Where on the branch | What |
| --- | --- |
| `apps/tone-studio-demo` | An app that plays a generated arrangement, with a drum grid, a piano roll and a clip browser |
| `packages/solid-tone/src/features/conductor` | Sections and macros: how a song changes over time |
| `packages/solid-tone/src/features/planner` | Plans harmony and patterns for a section |
| `packages/solid-tone/src/features/generators`, `features/sequencer/generators` | Write bass, chords, arpeggios, melodies and drums |

To run it, use a worktree, so that your own checkout stays as it is:

```sh
git worktree add ../tone-studio-music parked/music-generation
cd ../tone-studio-music
yarn && yarn build && yarn dev
```

Installing there needs [a GitHub token](../../../development.md#install-the-packages-in-another-project), because one of its tools comes from GitHub Packages.

To bring a part back:

- Move one part at a time, for the ticket that needs it. Do not merge the branch.
- It is written for Solid 1 and the old packages. The mixer, the sequencer and the core were all in `solid-tone`, and `tone-core` was what `tone-math` is now.
- Put it where [the architecture](../../../docs/architecture.md) says: plain functions in `tone-harmony` or `tone-rhythm`, components on top of `tone-session`.
- Some of its songs are modelled on an existing recording. Leave those there.

## Done when

- [ ] Every part is either used again or no longer wanted, and the branch can go.

## Log

- 2026-12-25: parked.
- 2026-12-26: the sequencer that planned bars ahead is gone as well, with its transformers: swing, accent, legato, staccato, quantize, transpose, invert, humanize and an arpeggiator. They are in this repo at `d88a141`, in `packages/tone-sequencer/src/transformers`. The composer may want what they know. As plain functions on a clip, and not as components.
