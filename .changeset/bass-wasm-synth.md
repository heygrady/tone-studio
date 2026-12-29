---
'@heygrady/tone-rack-wasm': minor
'@heygrady/tone-rack': minor
---

Upgrade `CORE_MONO_BASS` to true mono last-note-priority fingered legato glide (zero envelope retrigger on overlap, single active voice, raised `k.min(3.3)` ladder resonance cap for `acid-303`). Map all 8 bass archetypes to WASM (`moog-bass`, `sh101-bass`, `acid-303`, `sub-drone`, `rolling-saw`, `reese-dark`, `fm-bass`, `slap-bass`), fix single-note bass RMS calibration (`[33]` A1, `maxVoices: 1`), and add matching Web Audio profiles `acid-303` and `reese-dark`.
