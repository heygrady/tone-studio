---
title: Wave 2 — Cross-bar band interaction, unified swing & register arbiter
status: open
track: music
created: 2026-12-29
updated: 2026-12-29
---

Research audit (Thicket A) found arrangement-level blind spots between parts:

1. `composeBars.ts` slices `leadInBar`/`drumsInBar` to a single bar, hiding cross-bar lead pushes and next-bar beat-1 kicks from `interlockChordsUnderLead`, `duckArpUnderLead`, and `lockBassToKick`; `addBassApproachNote` runs after `lockBassToKick`.
2. `humanize.ts` exempts `bass` and `kick` from `swing`, causing straight-vs-swung flams; `Soundtrack.tsx` freezes groove/strum to `sheets[0]?.style` with tempo-blind `BACKBEAT_DELAY_MS = 5.5`.
3. `shouldPocketDrop` silently misses climax drops in `progressive`, `verse-chorus`, and `driving-opener`; `drumBreathBars` truncates `drums` without gating `fill`.
4. `RANGES.chords` overlaps `RANGES.bass` and `interlockChordsUnderLead` only shifts downward; `motif.ts` only matches original 4 forms; `phrasePhaseAt` hardcodes 8 bars.

## Done when

- [ ] Cross-bar `BandContext` feeds `interlock`, `breathe`, and `addBassApproachNote` (ordered before kick-locking).
- [ ] Shared tempo-proportional `GrooveProfile` aligns `swing` across bass/kick/hats/chords/arp and updates per active sheet.
- [ ] Unified section-boundary cue resolver prevents `drumBreathBars` from colliding with `buildPreDropRoll`/`fill`.
- [ ] Role-based motif selection covers all 8 forms and `phrasePhaseAt` tracks the active phrase length.

## Log

- 2026-12-29: Filed from Thicket A audit for Wave 2.
