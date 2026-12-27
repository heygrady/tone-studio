---
title: One sound all the way, from a key to the speakers and to a file
status: open
track: studio
created: 2026-12-26
updated: 2026-12-26
---

Nothing joins the sequencer to the mixer today. This is the thinnest studio that is whole: one bass, and every box on its way ([the studio](../../../docs/studio.md)). It shows whether the boxes and contracts are right before there are many of each.

It starts `tone-session`, `tone-rack` and the editor app, each as small as this needs. It replaces [261225-studio-tone-session](../closed/261225-studio-tone-session.md).

Effects around an instrument are skipped in a track today ([261225-studio-effect-inside-track](261225-studio-effect-inside-track.md)). Fix that first.

## Done when

- [ ] In the app, pressing a key plays the bass, and letting go ends it. Computer keys and keys on the screen both do.
- [ ] A clip of the same notes sounds the same from the sequencer. A test renders both and compares them.
- [ ] `studio render <file>` writes a WAV of it, without a browser, and it is the same sound again.
- [ ] The sound goes through instrument, channel, group, return and master. A test turns each of them down and hears it.
- [ ] No note hangs: not after stop, not after a tempo change, not when the window loses the keyboard.
- [ ] The boxes in the code have the names and the contracts of docs/studio.md, or the page has changed.
- [ ] The owner has pressed a key and heard it.

## Log

- 2026-12-26: filed. The owner approved the design.
