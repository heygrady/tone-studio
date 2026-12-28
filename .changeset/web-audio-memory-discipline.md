---
'@heygrady/tone-song': patch
'@heygrady/tone-sequencer': patch
'@heygrady/tone-rack': patch
'@heygrady/tone-session': patch
---

Harden endless-run Web Audio memory and CPU discipline: cap `planPhrases` history (`128` phrases), `startSong` segments (`16` bars), and `known` sheets (`16` LRU); eliminate per-step array allocations in `createClock`; share one immutable `WaveShaper` tanh curve in `createColor`; quantize `createDrumMachine` decay into 5% buckets; slim `cinema-strings` (`voices: 5, copies: 3`) and `analog-brass` (`voices: 4, copies: 2`) to cut real-time oscillator load in half; structurally memoize `RigConsole` channel inserts; and export `estimateRigNodes` / `RIG_BUDGET_WARN`.
