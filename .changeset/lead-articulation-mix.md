---
'@heygrady/tone-midi': minor
'@heygrady/tone-sequencer': minor
'@heygrady/tone-session': minor
---

Add optional `legato` and `articulation` (`normal | staccato | tenuto | accent`) fields to `ClipNote` and `legato` to `Midi` note-on events. Support true fingered legato overlap ordering (`on` before previous `off`) and articulation gate/loudness shaping in `createSequencer`. Give `lead` true L/C/R stereo staging (`-0.28..+0.28`) in `timbreDna`, add a `leadActive` clarity pocket (`chords -1.5 dB`, `arp -1.8 dB`), Verse→Chorus lead lift, and phrase-tail delay throws in `mixEngineer`.
