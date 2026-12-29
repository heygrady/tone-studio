---
title: Wave B — Genre Pack v2 Decoupling (MeterSpec, Open RoleGraph, MixProfile & GenreManifest)
status: closed
track: music
created: 2026-12-29
updated: 2026-12-29
---

Decouples generic procedural music production from baked-in synthwave assumptions so radically different genres (Disco / French House, 80s Pink Floyd / Space-Prog, Motorik/Krautrock, Piano Art-Pop) can onboard cleanly without breaking synthwave parity.

## Done when

- [x] **`MeterSpec`:** Generalizes hardcoded 4/4 `STEPS_PER_BAR = 16` across `tone-midi`, `tone-rhythm`, `tone-song`, `tone-sequencer`, and `tone-analyst` to support `4/4`, `6/8`, `3/4`, `5/4`, and `7/8` meters plus unified swing definitions.
- [x] **Open `RoleGraph`:** Replaces closed 6-part `PARTS` / `Rig.parts` / `CAST_POOLS` coupling with extensible genre-defined instrument roles and casts.
- [x] **`MixProfile` & `MasterProfile`:** Extracts hardcoded synthwave mixing/mastering defaults (`tapeDrive: 0.22`, `14.5 kHz` LPF, kick-only `Ducker`, bone-dry bass, `arp` counter-pan, `-14 LUFS` spectral targets) into per-genre declarative profiles.
- [x] **`GenreManifest`:** Unites `MeterSpec`, `RoleGraph`, `MixProfile`, `InstrumentCast`, pattern/progression libraries, and `ReferenceTarget` so `tone-dj`, `DjSoundtrack`, and `tone-analyst` never statically import `outrunPack`.

## Log

- 2026-12-29: Filed from multi-genre decoupling audit (`architecture-multi-genre-decoupling.md`).
- 2026-12-29: Completed and merged into `feat/studio-next` (`fa7de23`). Closed.
