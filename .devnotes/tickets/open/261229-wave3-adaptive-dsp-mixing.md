---
title: Wave 3 — Key-tracked ConsoleEq, PI stem-rider & dynamic spectral unmasking
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Research audit (Thicket F, Phase 1) shows all mixing curves are currently 100% open-loop constants with key-oblivious EQ/HPFs (`300/320/350/2800 Hz`, `240–300 Hz` HPFs, fixed `80 Hz` shelf) and bar-quantized broadband lead ducking. Classical control-theory DSP solves >80% of this fragility with provable stability and <0.5% browser CPU.

## Done when

- [ ] `ConsoleEq` and HPFs track the active key fundamental from `songWindow.findKey(bar)` with smooth ramps replacing `energy` step discontinuities.
- [ ] Real-time K-weighted momentary LUFS PI stem-rider (`±4.5 dB` clamp, deadband, anti-windup) + Dan Dugan melodic gain-sharing keep stems balanced across all cast swaps.
- [ ] Live lead-envelope sidechain peaking unmasking replaces blind bar-wide `-1.5/-1.8 dB` chord/arp ducking, with optional ISO-226 master contour compensation.

## Log

- 2026-12-29: Filed from Thicket F Phase 1 audit for Wave 3.
