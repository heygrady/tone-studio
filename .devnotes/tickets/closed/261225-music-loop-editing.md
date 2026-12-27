---
title: Change a loop while it plays, and hear it at once
status: closed
track: music
created: 2026-12-25
updated: 2026-12-26
---

Writing music here has to feel direct: click a note in a loop, and it is in the next round. Most of the parts exist. `tone-sequencer` has `StoreGenerator`, which plays the notes of an `EventStore` and plans again when they change, and `invalidateImmediate` for the current bar.

The older demo app has a drum grid and a piano roll to edit with ([261225-music-parked-code](../parked/261225-music-parked-code.md)). Do [261225-studio-tone-session](261225-studio-tone-session.md) first.

## Done when

- [ ] A loop of one or more bars plays. Adding, moving or deleting a note is heard in the same round, or in the next one if its time has passed.
- [ ] A deleted note never plays again.
- [ ] A test edits a loop while it plays, and listens.

## Log

- 2026-12-25: filed.
- 2026-12-26: closed, replaced by [261226-studio-editor-app](../open/261226-studio-editor-app.md).
