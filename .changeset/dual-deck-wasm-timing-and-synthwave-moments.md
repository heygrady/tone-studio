---
"@heygrady/tone-mixer": minor
"@heygrady/tone-rack-wasm": minor
"@heygrady/tone-rack": patch
"@heygrady/tone-song": minor
"@heygrady/tone-dj": minor
"@heygrady/tone-session": minor
---

- Add sample-accurate AudioWorklet note scheduling (`at`/`currentFrame` sub-quantum splitting), smooth in-Rust `turn()` parameter ramping (`synth_set_param_ramp`), and `highpass`/`sub` DSP parity in `@heygrady/tone-rack-wasm` (21.3 KB / 7.0 KB gz), plus matching bass `pitchEnv` presets in `@heygrady/tone-rack`.
- Add true overlapping Dual-Deck `createDeckMixer` (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`) and lazily latched `<DualDeckSoundtrack>` (`dualDeck={true}` on `<DjSoundtrack>`) locked to `ArrangementCueSheet.mixOutStartBar`, with dynamic genre packs and `masterProfile.ceilingDb`/`limiter` support.
- Upgrade Synthwave's 8 legacy forms onto the 13-role architecture (`pre-chorus`, modulating `bridge`, `solo`, `overture`/`reprise`/`coda`), implement audible `stop-time` and `final-chorus-lift` moments, and add lossless `.txt` round-tripping for `moment`, `harmonicPush`, `preDropRoll`, `keyShift`, and `modeShift`.
