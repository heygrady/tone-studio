---
'@heygrady/tone-core': minor
'@heygrady/tone-rack': patch
'@heygrady/tone-session': patch
---

Add `createAudioMonitor` read-only master audio health watchdog (`nan-poison`, `silent-dropout`, `context-suspended`, `context-interrupted`, `node-budget-high`, `audio-error`) and `audioProbe` live node counters in `@heygrady/tone-core`, fix per-hit `ToneBufferSource` disposal leaks in `createDrumMachine` and `createEffects` in `@heygrady/tone-rack`, and wire `onHealthEvent` into `<Soundtrack>` and Studio's Audio Health LED.
