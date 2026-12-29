---
title: Wave A — Pure-synthesis WASM cores (plucked-string, drawbar-organ) & 6-pedal Stompbox Board
status: closed
track: studio
created: 2026-12-29
updated: 2026-12-29
---

100% pure-synthesis (zero samples!) sound-design expansion unlocking Disco / French House and 80s Pink Floyd / Space-Prog Synth-Rock on top of our `#![no_std]` Rust/WASM synth engine and zero-churn Tone.js console.

## Done when

- [x] **Core #6 `plucked-string`** (`packages/tone-rack-wasm/rust/src/lib.rs`): Extended Karplus-Strong waveguide with static ring-buffer pool (`6 × 1024`, zero heap/GC), 1st-order Thiran allpass fractional delay, pick-position comb filter (`beta`), pitch-compensated `T60` damping + DC blocker + singing sustain ceiling, 2-pole TPT SVF magnetic pickup resonance EQ, and legato hammer-on/pull-off.
- [x] **Core #7 `drawbar-organ`** (`packages/tone-rack-wasm/rust/src/lib.rs`): 9-drawbar Hammond B3 / Farfisa additive bank phase-locked to a single `0.5×` accumulator, Nyquist-safe top-octave foldback, single-trigger 2nd/3rd harmonic percussion, key-click transient, scanner vibrato/chorus, and tube preamp warmth.
- [x] Total `tone_synth.wasm` stays `<= 23 KB` raw (`20,346 B` raw / `6.8 KB` gz); `WASM_SYNTH_BUNDLE_BYTES` / `WASM_SYNTH_BUNDLE_LABEL` updated.
- [x] **10 new pure-synth profiles** registered & calibrated in `tone-rack` (Web Audio fallback) and `tone-rack-wasm` (full 4-knob `MacroModulationSpec`): `funk-strat`, `gilmour-lead`, `pink-arp-guitar`, `funk-clav`, `electric-sitar`, `nylon-pluck`, `hammond-b3`, `farfisa-prog`, `disco-organ`, `rhodes-suitcase`.
- [x] **Classic 6-pedal zero-churn Stompbox Board** (`packages/tone-mixer/src/pedals/`): `Overdrive` (`ts` / `muff`), `Phaser` (4-stage allpass, feedback `<= 0.72`), `Rotary` (Leslie 122 800 Hz crossover + asymmetric inertia ramps), `AutoWah` (Mu-Tron III envelope filter, `Q <= 8.0`), `Tremolo` (Fender Twin mono / Rhodes stereo auto-pan), `TapeDelay` (dotted-8th dark tape delay).
- [x] `ChannelInsertSchema` in `packages/tone-session/src/session.ts` extended for all 6 pedals (backward-compatible) and wired into `RigConsole.tsx` `ChannelFxRack` with zero churn.
- [x] Studio `WasmRack.tsx` displays all 7 WASM cores interactively.

## Log

- 2026-12-29: Filed from Wave A architecture blueprint (`architecture-pedals-and-synth-guitar.md`).
- 2026-12-29: Completed and merged into `feat/studio-next` (`3987668`). Closed.
