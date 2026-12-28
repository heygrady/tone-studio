---
'@heygrady/tone-rack': minor
---

Add Tier 2 offline-baked multisample synthesis engine (`bakeMultisampleBank`, `createBakedSynth`, `createBakedSynthFromProfile`) with equal-power crossfaded sustain loops, bounded polyphony with anti-click voice stealing (`oldest-released` → `oldest-active`), shared post-filter/`createEnsemble`, and zero per-note buffer allocations.
