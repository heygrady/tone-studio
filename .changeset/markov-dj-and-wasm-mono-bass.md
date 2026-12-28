---
"@heygrady/tone-dj": minor
"@heygrady/tone-rack-wasm": minor
---

- `@heygrady/tone-dj`: Replace fixed modulo chapter cycling with a deterministic constrained Markov chapter walk (never repeating back-to-back chapters) and energy-delta driven transition selection (`riser-drop` on big lifts, `ambient-bridge`/`filter-wash` on big drops, `bass-swap`/`filter-wash` on steady grooves).
- `@heygrady/tone-rack-wasm`: Add 4th `#![no_std]` Rust/WASM synth core `mono-bass` (`core_id = 3`: dual detuned PolyBLEP saws, tight mono sub-octave, snappy filter envelope, 24dB ZDF ladder filter) and map `moog-bass` & `sh101-bass` onto it.
