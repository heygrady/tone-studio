---
'@heygrady/tone-rack-wasm': minor
---

Expand the `#![no_std]` Rust/WASM synth core with `attack`, `sustain`, `filterEnv`, and `glide` parameters (`8,815 B` / `8.6 KB`), add curated per-profile `WASM_PROFILE_PRESETS` (`cinema-strings`, `hybrid-strings`, `warm-pad`, `analog-brass`, `neon-lead`, `glass-pluck`, `modular-arp`, `dream-bell`), and route `modular-arp` and `dream-bell` to the 4-frame morphing `wavetable` core.
