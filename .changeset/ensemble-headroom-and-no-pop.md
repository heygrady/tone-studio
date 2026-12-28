---
'@heygrady/tone-rack': patch
---

Fix 3-tap BBD ensemble crackling and pops in `createEnsemble`: normalize summed `wetBus` gain to `1/3` (preventing +9.5 dB overload on loud chords), switch delay LFOs to bipolar modulation around `center >= 0.006s` (eliminating double-offset jump), and smoothly ramp initial wet mix over `50ms`.
