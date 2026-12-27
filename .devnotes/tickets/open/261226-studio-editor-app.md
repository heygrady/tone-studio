---
title: The editor app, a window on the song sheet
status: open
track: studio
created: 2026-12-26
updated: 2026-12-26
---

The app is what holds the project together: when a box is wrong, it is noticed here. It grows with each step and is never a project of its own. Replaces [261225-studio-editor-app](../closed/261225-studio-editor-app.md) and [261225-music-loop-editing](../closed/261225-music-loop-editing.md).

Five views, all on the same sheet:

| View | Shows | Comes with |
| --- | --- | --- |
| Rack | Sounds and their knobs, and a keyboard | [one sound](261226-studio-one-sound.md) |
| Console | Mixer and meters | [the full rig](261226-studio-full-rig.md) |
| Patterns | Drum grid and piano roll | [the song sheet](261226-music-song-sheet.md) |
| Song | Sections, chords and moods | [the song sheet](261226-music-song-sheet.md) |
| Listen | Two versions, unnamed, and the verdict | [agent sessions](261226-music-agent-sessions.md) |

Whatever a view changes, it changes in the sheet, the pattern or the rig, and saves the same text that an agent writes. The older app's drum grid and piano roll are worth taking ([261225-music-parked-code](../parked/261225-music-parked-code.md)). Its state is not.

## Done when

- [ ] All five views work on a saved piece, and a piece saved in the app passes `studio check` unchanged.
- [ ] A note that is added, moved or deleted while a loop plays is heard in the same round, or in the next one if its time has passed. A deleted note never plays again.
- [ ] A verdict in Listen goes to the ledger.

## Log

- 2026-12-26: filed.
- 2026-12-26: [the app](../../../apps/studio/README.md) is there, with the view Rack for one sound. Plain Vite, because it is one page without a server. It opens a session and does not save yet.
