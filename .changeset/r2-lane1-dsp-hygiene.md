---
'@heygrady/tone-core': patch
'@heygrady/tone-mixer': minor
'@heygrady/tone-rack': minor
'@heygrady/tone-rack-wasm': minor
---

Round 2 DSP/engine hygiene: split `tone-rack/profiles` barrel into `registry.ts` + `catalog.ts`, lazy-allocate `Tone.Chorus` in `createEffects`, add Web Audio `pitchEnv` and WASM `turn(..., over)` ramping + `WASM_SYNTH_BUNDLE_*` metadata, promote `PreDelay` to `tone-mixer`, fix `safeMute` via `safeRamp`, and retire unused duplicate `tone-mixer` `devices`/`presets` subpaths.
