---
title: Studio 4350 refresh with tron/dreamwave presets, stinger pads, and Export MIDI
status: closed
track: studio
created: 2026-12-27
updated: 2026-12-27
---

`apps/studio` (`http://localhost:4350/`) still has stale `grid`-only presets, no stinger audition pads, and no way to export a generated track to `.mid` for DAW inspection.

## Done when

- [ ] Presets refreshed to showcase `nightdrive`, `tron`, `dreamwave`, `grid`, and `outrun`.
- [ ] Stinger audition pads (`hit`, `clear`, `danger`, `level-up`, etc.) wired to `<StingerPlayer>` locked to `<Soundtrack onKeyChange>`.
- [ ] **Export MIDI (`.mid`)** button downloads the current generated/selected song via `exportMidi`.
- [ ] `apps/studio` builds and passes `yarn check` with 0 warnings/errors.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 3).

- 2026-12-27: Done in 1.0.0.
