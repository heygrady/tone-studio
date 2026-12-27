---
title: Lazy synth Chorus, PatchBay allNotesOff, Mixer Solo-in-Place, and shared rightNow
status: closed
track: studio
created: 2026-12-27
updated: 2026-12-27
---

Every mono synth with `space: 0` currently allocates and starts a live `Tone.Chorus` node. `PatchBay` lacks `allNotesOff()` (standard MIDI panic/stop contract), `tone-mixer` lacks Solo-in-Place (`solo`), and `rightNow()` is duplicated across packages with `immediate()` vs `Tone.now()` drift.

## Done when

- [ ] `createSynth` lazily allocates/starts `Tone.Chorus` only when `space > 0` (saving CPU/GC on mono bass).
- [ ] `PatchBay` exposes `allNotesOff(at?)` and `tap(fn)` for panic/monitoring.
- [ ] `tone-mixer` `Channel` / `Console` supports `solo` (Solo-in-Place).
- [ ] `rightNow()` unified in `@heygrady/tone-core/nodes` and reused by `tone-rack`.
- [ ] Unit tests pass with 0 warnings/errors.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 2).

- 2026-12-27: Done in 1.0.0.
