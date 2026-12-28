---
'@heygrady/tone-session': patch
---

Refactor `<Soundtrack>` and `<RigConsole>` to a permanent console architecture: mount Master, Compressor, Tape Warmth, Reverb (`ConvolverNode`), PingPongDelay, Groups, Channels, and PatchBay once per session and swap only changed synth profiles in-place when switching rigs, eliminating Web Audio teardown spikes and impulse-response regeneration mid-session.
