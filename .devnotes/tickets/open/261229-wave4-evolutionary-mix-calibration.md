---
title: Wave 4 — Offline CMA-ES rig calibrator & frozen CPPN macro-expression surfaces
status: open
track: music
created: 2026-12-29
updated: 2026-12-29
---

Research audit (Thicket F, Phase 2) distinguishes where `neat-js` adds genuine leverage versus where classical DSP wins: real-time neural fader-riding risks oscillation on unseen patches, whereas **offline** optimization and **open-loop** macro surfaces give musical expressiveness with 0% runtime ML overhead.

## Done when

- [ ] Headless Node calibrator runs `@neat-evolution/evolution-optimizer` (`CMAES`) against `@heygrady/tone-analyst` (`measure`, `spectral4Of`, `subMonoCorrOf`, `crestDbOf`) to auto-tune `CAST_POOLS` trims, rig defaults, and `MixEngineerConfig`.
- [ ] Compact offline-evolved, frozen feedforward CPPNs (≤15 nodes, bounded `tanh`) replace piecewise-linear `curve()` segments with smooth, coupled multi-mood/phrase expression surfaces.
- [ ] `DjTelemetryEvent` (`sounds-good`/`sounds-bad`) feeds an offline contextual bandit report for tuning station preferences.

## Log

- 2026-12-29: Filed from Thicket F Phase 2 audit for Wave 4.
