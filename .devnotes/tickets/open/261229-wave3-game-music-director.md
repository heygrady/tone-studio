---
title: Wave 3 — Stateful MusicDirector v2, quantized stingers & GameMixBus
status: open
track: music
created: 2026-12-29
updated: 2026-12-29
---

Research audit (Thicket D) surfaced game-integration bugs affecting paused playback, cue slewing, and stingers:

1. In Hexagonoids, `paused === true` maps to `'menu'` (`deep-space`), triggering `dj.skipNext()` on pause and resume and discarding the gameplay track.
2. `Soundtrack.tsx` never updates `latestMoods` from `slewedCueMoods`, freezing `density`/`tension` for cue-only callers; raw `moods` shadows `CUE_TABLE`.
3. `StingerPlayer.tsx` fires unquantized (`Tone.now() + 0.005`), chord-blind, and dry outside `RigConsole`.
4. Bespoke `MusicRoomNode` ducking uses a symmetric 600 ms follower and lets continuous thruster SFX pin music down.

## Done when

- [ ] `createMusicDirector` adds hysteresis, dwell, event-driven phases, and bar-sync launches without discarding paused tracks.
- [ ] `StingerPlayer` quantizes to the `Clock`, reads active chord tones, and routes through `RigConsole`'s returns.
- [ ] Reusable `@heygrady/tone-mixer` `GameMixBus` provides fast-attack/slow-release SFX ducking, sub-bass shelf, and `PauseMuffle`.

## Log

- 2026-12-29: Filed from Thicket D audit for Wave 3.
