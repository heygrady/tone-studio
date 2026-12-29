---
title: Wave 2 — Unified CueSheet, zero-churn EarCandy FX & split FX bus
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Research audit (Thicket B) identified gaps in producer transitions and FX synthesis:

1. Producer moves are split across 6 modules with no shared `CueSheet`; `bassSolo` and `drumBreak` spotlights are unreachable in `forms.ts`, and `sectionKind` checks roles missing from `SECTION_ROLES`.
2. `createEffects.ts` allocates/disposes a fresh `Tone.ToneBufferSource` per hit, flushes its cache on `setTempo()`/`decay` changes, hardcodes fixed frequencies, and lacks downlifters, impacts, and tape stops.
3. All 5 rigs route sub-booms and risers through one wet `effects` strip into Hall/Delay with no HPF insert; intra-song drops lack the HPF/washout automation used on DJ switches.

## Done when

- [ ] `CueSheet` / `ProducerEvent[]` and `SectionMoment` (`bass-solo`, `drum-break`, `stop-time`, `tape-stop`, `final-chorus-lift`) live in `tone-song`.
- [ ] Zero-churn, key-locked, tempo-synced `EarCandy` voice (`ear-candy` WASM core + Web Audio fallback) replaces per-hit buffer churn.
- [ ] Rigs split `fx-sub` (mono dry) vs. `fx-air` (280 Hz HPF wide wet) and wire cue-driven intra-song automation.

## Log

- 2026-12-29: Filed from Thicket B audit for Wave 2.
