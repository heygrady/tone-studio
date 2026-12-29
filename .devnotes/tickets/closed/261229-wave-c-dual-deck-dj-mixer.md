---
title: Wave C — True Dual-Deck DJ Mixer (DeckMixer, 3-Band Kill EQ, Isolated Wet Tails & Crossfader)
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Replaces single-timeline `SongWindow` splicing with a true Pioneer/Rekordbox-inspired Dual-Deck `DeckMixer` (`Deck A` + `Deck B`) so Track A's outro phrase literally locks onto and overlaps Track B's intro phrase with zero clicks, zero delay pitch-warp, and zero awkward shifts.

## Done when

- [ ] **`createDeck()`:** Encapsulates an independent `SongWindow`, `Sequencer`, `Rig`/seed/`Timbral DNA`, 3-band Kill EQ isolator, Color FX HPF/LPF, and isolated delay/reverb send gates so retiring deck tails decay cleanly at their own tempo.
- [ ] **`createDeckMixer()`:** Coordinates `PLAYING_A -> CUED_B -> CROSSFADING(overlapBars) -> PLAYING_B` synchronized to a shared `Clock`, with equal-power crossfader and simultaneous dual-deck `bass-swap`, `filter-wash`, `ambient-bridge`, and `riser-drop` choreography.
- [ ] **Phrase-locked Mix-In / Mix-Out:** Uses `ArrangementCueSheet.mixOutStartBar` so Track A mixes out on its natural outro phrase rather than truncating at an arbitrary bar count.
- [x] **Offline transition scoring:** `tone-analyst` renders and scores real Track A → Track B handoff windows (`scoreTransition`).

## Log

- 2026-12-29: Filed from Song Templates & Transitions clean-sheet audit (`architecture-song-templates-transitions.md`).
- 2026-12-29: Added offline `scoreTransition` + `analyzeTransitionAudio` scorer in `@heygrady/tone-analyst`.
