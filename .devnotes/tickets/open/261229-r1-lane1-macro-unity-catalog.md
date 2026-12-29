---
title: Round 1 Lane 1 — MacroModulationSpec, unity space blend, /127 drums & InstrumentDescriptor
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Round 1 systemic burn-down for `@heygrady/tone-rack` and `@heygrady/tone-rack-wasm` (from Round 1 gremlin hunt).

## Done when

- [ ] Shared `MacroModulationSpec` unifies Web Audio (`createSynth`) and Rust/WASM (`WASM_PROFILE_PRESETS`) knob curves (`tone`, `decay`, `color`, `space`) so both engines move identically across `0..1`.
- [ ] `space` knob uses a unity-gain wet/dry blend (no `+4 dB` loudness bump at high space).
- [ ] Drum velocity scaling uses consistent `/127` normalization across Web Audio `DrumMachine` and offline drum rendering.
- [ ] `InstrumentDescriptor` registry replaces ad-hoc profile/core branching and eliminates silent fallbacks.

## Log

- 2026-12-29: Filed from Round 1 systemic gremlin hunt.
