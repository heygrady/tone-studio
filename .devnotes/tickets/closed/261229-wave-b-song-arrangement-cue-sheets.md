---
title: Wave B — Variable-length Song Arrangements, ArrangementCueSheet & Section-Harmonized Motifs
status: closed
track: music
created: 2026-12-29
updated: 2026-12-29
---

Replaces rigid hardcoded 64-bar song forms (which get truncated mid-chorus at `barsPerTrack = 48`) with a phrase-locked arrangement grammar, explicit DJ cue sheets, smooth section mood envelopes, and section-harmonized motifs.

## Done when

- [x] **`buildArrangement(style, targetBars, rng)` + `ArrangementCueSheet`:** Generates natural variable-length songs (`32`, `48`, `64`, `80+` bars) with guaranteed intros, phrase-aligned sections, and DJ-friendly outros (`mixOutStartBar`, `mixOutEndBar`, `introEndBar`, `dropBar`, `phraseBars`).
- [x] **Smooth section mood envelopes:** Eliminates severe `±0.35..0.48` mood cliffs at section boundaries in `forms.ts` (`pre-chorus-drop`, `halftime-bridge`, `cinematic-build`).
- [x] **Phrase-native, section-harmonized motifs:** Generates 4-bar motifs natively when `phrase === 4` (no `.slice()` truncation), honors declarative `lead: 'a' | 'b'`, and re-harmonizes motif degrees against each section's actual chord progression instead of pasting `lockedA`/`lockedB` over mismatched harmony.
- [x] **Role-based section hooks:** Replaces hardcoded section-name sets (`ARP_ECHO_SECTIONS`, `BASS_ANCHOR_SECTIONS`, `DROP_SECTIONS`, `BREAK_SECTIONS`) with `section.role` + explicit flags, and unifies pre-drop roll vs. `drumBreathBars` ownership.

## Log

- 2026-12-29: Filed from Song Templates & Transitions clean-sheet audit (`architecture-song-templates-transitions.md`); builds on Phase 1 handoff fixes (`f836e26`).
- 2026-12-29: Completed and merged into `feat/studio-next` (`fa7de23`). Closed.
