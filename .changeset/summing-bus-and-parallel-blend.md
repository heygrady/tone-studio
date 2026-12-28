---
'@heygrady/tone-core': minor
'@heygrady/tone-rack': patch
---

Add gain-staged `createSummingBus` (`coherent` `1/N` and `uncorrelated` `1/√N` laws) and equal-power de-zippered `createParallelBlend` primitives to `@heygrady/tone-core/nodes` (type-only re-exports from `@heygrady/tone-core`), and refactor `createEnsemble` to reuse both.
