---
title: tone-session, one simple way to use the mixer and the sequencer
status: closed
track: studio
created: 2026-12-25
updated: 2026-12-26
---

A SolidJS app that wants tracks and clips needs `solid-tone`, `tone-mixer` and `tone-sequencer`, and has to nest `Studio`, `TransportProvider`, `Transport`, `Track` and `Sequencer` in the right order. `tone-session` joins them, so that an app starts with one package and a few lines.

It is on top: it may import every other package, and no package may import it. The mixer and the sequencer stay useful alone.

Fix [261225-studio-effect-inside-track](../open/261225-studio-effect-inside-track.md) first.

## Done when

- [ ] An app plays two tracks with clips, volume and one shared reverb, and depends on `tone-session` alone.
- [ ] It starts audio through the same `LazyAudio` as single sounds.
- [ ] The README has that app as its example, and a test plays it and listens.

## Log

- 2026-12-25: filed. The package split left room for it.
- 2026-12-26: closed, replaced by [261226-studio-one-sound](../open/261226-studio-one-sound.md).
