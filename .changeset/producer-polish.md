---
'@heygrady/tone-song': minor
'@heygrady/tone-rack': minor
'@heygrady/tone-session': minor
---

Producer polish: acoustic realism, harmonic gravity, and performed automation:

- **@heygrady/tone-song**: Harmonic gravity in the motif engine (barline anticipation push and tendency-tone suspensions) and opt-in arrangement breathing (`breathe: true` for lead/arp velocity conversation and 2-beat pre-drop pocket drops).
- **@heygrady/tone-rack**: Stereo-swept drum kit staging (`tomhi` → `tommid` → `tomlo` L→C→R, centered kick/snare), deterministic round-robin hi-hat micro-variation, and delayed expressive vibrato on `analog-brass` and `neon-lead`.
- **@heygrady/tone-session**: Performed 8-bar arp filter sweeps and final-bar lead/chords reverb & delay throws (`phrasePhaseAt` / `turnKnobs`), plus `breathe?: boolean` forwarded through `<Soundtrack>`.
