---
"@heygrady/tone-session": patch
---

Fix `SongWindow` lookahead blind spot by invalidating and recomposing unplayed transition bars on `transitionTo`/`setSheets`, replace split track identity signals with a single atomic `activeTrack` tuple in `<DjSoundtrack>` / `<Soundtrack>`, smooth non-drop transition release, and protect ringing `PingPongDelay` tails via a brief duck/feedback-clear before tempo retiming.
