---
title: Upgrade tone-analyst with True Peak dBTP, rig.layers validation, and scorecard columns
status: closed
track: studio
created: 2026-12-27
updated: 2026-12-27
---

`tone-analyst` measures sample peak rather than 4x oversampled True Peak (`dBTP`, ITU-R BS.1770), `faults.ts` never validates `rig.layers` group references, and `formatScorecard()` hides `leadRestRatio`, `dynamicArcDb`, and chord/lead `voicing` clearance from its Markdown table.

## Done when

- [ ] `faults.ts` validates `rig.layers` group references and roles.
- [ ] `measure.ts` computes 4x oversampled True Peak (`dBTP`).
- [ ] `audit.ts` adds a `bassVsChords` balance check and surfaces `Rest`, `Arc`, and `Clearance` in `formatScorecard()`.
- [ ] Unit tests in `packages/tone-analyst` pass with 0 warnings/errors.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 3).

- 2026-12-27: Done in 1.0.0.
