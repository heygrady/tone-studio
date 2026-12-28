---
"@heygrady/tone-mixer": minor
---

Expose `ceiling?: number | false` (`-24..0` dBFS clamped, default `-1`) on `<Master>`'s zero-latency soft ceiling and add an optional `limiter?: boolean` prop (default `false`) to insert a lookahead `Tone.Limiter(ceiling)` ahead of the ceiling.
