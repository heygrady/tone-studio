---
title: Make the mixer and the sequencer ready to publish
status: open
track: studio
created: 2026-12-25
updated: 2026-12-26
---

`tone-mixer` and `tone-sequencer` are private. An app outside this repo needs them published, together with `tone-midi` and `tone-math`, which they depend on.

Known gaps:

- **An old `tone-sequencer` is published,** at 0.1.0 and 0.1.1. The first new version has to be higher, and its changelog has to say that it is a different package.

## Done when

- [ ] The gaps above are fixed, or written down as they are.
- [ ] Each package has a `LICENSE`, a README for people outside the repo, and a changeset.
- [ ] `"private": true` is gone from each, and the versions are higher than every published one.

## Log

- 2026-12-25: filed. Not before `tone-session` shows what an app needs from them.
- 2026-12-26: four gaps are gone with the old sequencer. It planned bars ahead and booked every note, and it logged. The new one looks one step ahead ([how it works](../../../packages/tone-sequencer/docs/sequencer.md)).
