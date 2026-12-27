---
'@heygrady/tone-sequencer': minor
'@heygrady/tone-rack': minor
'@heygrady/tone-session': minor
---

0.6.0 Studio parity, multi-instrument layering, and hybrid orchestral voices:

- **@heygrady/tone-sequencer**: Multi-instrument `PatchBay` fan-out (`createPatchBay` routes each part to all plugged instruments with selective unplugging and per-instrument error isolation).
- **@heygrady/tone-rack**: Added `createSampler` + `<Sampler>` backed by `Tone.Sampler` with full 4-knob control, plus the zero-asset `'hybrid-strings'` bowed orchestral synth profile.
- **@heygrady/tone-session**: Unified offline `songSession` with `production="studio"` parity (`production.ts`, `--raw` CLI opt-out), added `<Soundtrack pack={...} />` with optional `library`, and added extensible role-based `rig.layers` with transpose, `RigConsole` strips, `MixEngineer`, and `mutateRig` support.
