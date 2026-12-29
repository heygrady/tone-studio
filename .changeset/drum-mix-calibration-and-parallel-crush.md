---
'@heygrady/tone-mixer': patch
'@heygrady/tone-rack': patch
'@heygrady/tone-session': patch
'@heygrady/tone-song': patch
---

Fix `ParallelCrush` dry-bus attenuation bug by keeping the dry kit at unity (`1.0`) with `+6 dB` NY parallel makeup gain, calibrate high-crest percussion (`hat`, `open`, `crash`, `ride`, `clap`, `shaker`, `tamb`) across all 7 drum kits to studio `rms80ms` pockets, restore calibrated drum faders across all 7 rigs, trim `driving-opener`'s `drive-out` from 16 to 8 bars, and wire live `plan`, `spotlight`, `onLiveRig`, and `AudioHealth` introspection through `DualDeckSoundtrack` / `DjSoundtrack`.
