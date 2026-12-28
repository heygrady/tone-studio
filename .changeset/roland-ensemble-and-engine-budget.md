---
'@heygrady/tone-rack': minor
'@heygrady/tone-session': patch
---

Add fixed O(1) Roland `'juno'` / `'solina'` 3-tap stereo BBD `createEnsemble` and the `SoundEngineBudget` / `resolveVoiceBudget` voice-budget contract; migrate `cinema-strings`, `hybrid-strings`, `analog-brass`, and `warm-pad` to BBD ensembles to cut polyphonic oscillator load dramatically while keeping wider stereo sound and LUFS calibration; update `estimateRigNodes` to match delivered voice budgets.
