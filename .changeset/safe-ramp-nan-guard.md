---
'@heygrady/tone-core': patch
---

Guard `safeRamp` against Tone.js `Param.cancelAndHoldAtTime` `RangeError: got: NaN` on overlapping same-tick or zero-duration ramps, and ignore non-finite values.
