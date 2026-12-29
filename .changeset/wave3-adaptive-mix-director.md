---
'@heygrady/tone-session': minor
---

Add key-tracked `ConsoleEq` frequency carving (`tonicHz` via `tonicSubHzFromKey`), smooth S-curve Verse/Chorus lift ramps in `mixEngineer`, live key-locked `rootMidi` routing to `EffectsRack` in `RigConsole`, `slewedCueMoods` propagation into `latestMoods` for cue-only callers, stateful `createMusicDirector` with hysteresis and dwell time, and optional `beatQuantize` / `quantizeDelayMs` on `StingerPlayer`.
