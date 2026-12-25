---
title: Make the mixer and the sequencer ready to publish
status: open
track: studio
created: 2026-12-25
updated: 2026-12-25
---

`tone-mixer` and `tone-sequencer` are private. An app outside this repo needs them published, together with `tone-midi`, `tone-rhythm` and `tone-math`, which they depend on.

Known gaps:

- **An old `tone-sequencer` is published,** at 0.1.0 and 0.1.1. The first new version has to be higher, and its changelog has to say that it is a different package.
- **The transport writes to the console** when it is made, stopped and disposed.
- **An edit during a loop can come late on the first beat.** Tone.js plays the first beat of a new round before it reports the new bar, so that beat can still have the old notes.
- **Two clips with a note on the same step:** only the first clip's window is remembered for that step, so clearing notes later leaves the other window's list out of date.
- **`cascadeProfiler`** measures how long planning takes. Decide whether it stays.

## Done when

- [ ] The gaps above are fixed, or written down as they are.
- [ ] Each package has a `LICENSE`, a README for people outside the repo, and a changeset.
- [ ] `"private": true` is gone from each, and the versions are higher than every published one.

## Log

- 2026-12-25: filed. Not before `tone-session` shows what an app needs from them.
