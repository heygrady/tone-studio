---
title: Clean 1.0 Soundtrack contract, smooth cue slewing, and songSession parity
status: closed
track: studio
created: 2026-12-27
updated: 2026-12-27
---

`SoundtrackProps` carries 5 redundant legacy boolean props (`humanize`, `effects`, `breathe`, `interlock`, `timbreDna`) alongside `production?: ProductionMode`. Changing `cue` jumps `tension`/`density`/`energy` instantaneously instead of slewing smoothly. `songSession` ignores `cue` and `mixEngineer`, and `SoundtrackRoom` leaves outgoing rig slots undisposed in `isOffline` mode.

## Done when

- [ ] `Soundtrack` cleanly slews `cue` mood transitions smoothly over ~2–4s inside `SoundtrackRoom` so game-state cue changes never jar.
- [ ] `songSession` accepts `cue?: MusicCue` and `mixEngineer?: MixEngineer` for 100% offline/live parity.
- [ ] Outgoing rig slots in `SoundtrackRoom` dispose cleanly in `isOffline` mode as well as live playback.
- [ ] Legacy 5 boolean props on `SoundtrackProps` trimmed cleanly for 1.0 (keeping `production?: ProductionMode` as the single declarative contract) and all tests/callers updated.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 3).

- 2026-12-27: Done in 1.0.0.
