---
'@heygrady/tone-song': minor
'@heygrady/tone-session': minor
---

0.5.0 Domain Cleanup & Musical Upgrade:

- **@heygrady/tone-song**: Self-contained `SongSheet.patterns` & `SongSheet.progressions`, finished `GenrePack` migration with `StyleBlueprint` & `forms`, cross-part motif migration (`deriveArpEcho`, `deriveBassAnchor`), cross-key `V7` harmonic turnaround bridge in `startSong.transitionTo`, and reactive `Song.setOptions`.
- **@heygrady/tone-session**: Studio-quality `production="studio"` default on `<Soundtrack>` with reactive `setOptions` forwarding, in-place per-song Timbral DNA (no graph rebuilds on song switches), pluggable `MixEngineer` (`createMixEngineer`, `defaultMixEngineer`), and semantic Music Director (`MusicCue`, `cueMoods`, `cue` prop).
