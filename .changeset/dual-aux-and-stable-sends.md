---
"@heygrady/tone-mixer": patch
"@heygrady/tone-session": minor
---

Keep mounted `<Send>` nodes key-stable in `Channel` (ramping absent sends to `-Infinity` dB instead of tearing down `Tone.Gain`), add a permanent Dual-Aux `plate` return (`1.1s`) alongside the permanent `reverb` hall return in `RigConsole`, and crossfade `reverb`/`plate` send balance per song seed in `mutateRig` with zero `ConvolverNode` rebuilds.
