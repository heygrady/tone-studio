---
'@heygrady/tone-mixer': patch
'@heygrady/tone-session': patch
---

Fix `ParallelCrush` dry-bus attenuation bug by keeping the dry kit at unity (`1.0`) with `+6 dB` NY parallel makeup gain, and restore calibrated drum faders (`+2.0` to `+3.5 dB`) across all 7 rigs so drums sit cleanly in the pocket without burying melodic stems.
