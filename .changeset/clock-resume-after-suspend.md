---
'@heygrady/tone-sequencer': patch
'@heygrady/tone-session': patch
---

Allow `Clock` `startAt` to accept a getter `() => number` and pass `startAt={() => resumeStep}` from `<Soundtrack>` so `Clock` resumes at the live step instead of step `0` after `AudioContext` `suspended -> running` or `playing` toggles; also guard `songWindow.advance()` to re-compose on backward seeks.
