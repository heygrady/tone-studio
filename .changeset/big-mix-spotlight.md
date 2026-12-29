---
'@heygrady/tone-session': minor
---

Add optional `eq`, `grit`, and `crush` channel schema fields with tailored per-rig 3-band Console EQ curves; wire live `spotlight` (`leadActive`, `bassSolo`, `drumBreak`, `sectionKind`) from `Soundtrack` into `mixEngineer` for clarity pocket, bass solo lean-in, drum break punch, and pre-chorus→chorus 3D bloom; and add permanent `PreDelay` (`32ms` Hall / `20ms` Plate) and band-limited `400 Hz–5 kHz` `PingPongDelay` returns in `RigConsole`.
