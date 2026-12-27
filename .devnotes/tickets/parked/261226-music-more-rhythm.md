---
title: Swing, triplets, and two notes at once
status: parked
track: music
created: 2026-12-26
updated: 2026-12-26
---

Reopen: when a style needs one of them, or when an agent or the owner misses one in a piece.

[The format](../../../packages/tone-song/docs/format.md) has 16 equal steps in a bar, and bass, arp and lead play one note at a time. Classic outrun gets by with that. Three things are missing:

- **Swing:** every second sixteenth comes a little late. It is one number for a whole song, not something to draw in a pattern. `tone-rhythm` can already work it out. The open question is who does it: the composer, with steps such as `1.2`, or the clock, for all parts at once.
- **Triplets:** three notes in the time of two or four. A row of 16 signs cannot show them. One way is a beat with three signs, which breaks the rule that every beat has four, and that rule is what keeps a model from losing count.
- **Two notes at once** in the arp or the lead, for harmonies and stabs. A second row `notes 2` would keep one sign for each step.

## Done when

- [ ] Each of the three is either in the format or turned down, with the reason.
- [ ] Two small models write each new notation without a mistake, from the page alone.

## Log

- 2026-12-26: filed and parked. The flow of a song came first.
