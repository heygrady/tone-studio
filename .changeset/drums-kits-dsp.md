---
'@heygrady/tone-rack': minor
---

Add 5 classic drum kit archetypes (`linndrum`, `tr-808`, `tr-909`, `simmons-hex`, `industrial-forge`) alongside `gated-80s` and `cinema-drums` (7 total, all 14 `DRUM_VOICES`). Upgrade `createDrumMachine` with per-voice deterministic round-robin across `snare`, `clap`, `shaker`, `tamb`, `rim`, and `toms`; dual baked soft/hard `snare` velocity layers + subtle velocity-to-rate tilt; and multi-open-hat choke tracking.
