---
title: One sound all the way, from a key to the speakers and to a file
status: open
track: studio
created: 2026-12-26
updated: 2026-12-26
---

Nothing joins the sequencer to the mixer today. This is the thinnest studio that is whole: one bass, and every box on its way ([the studio](../../../docs/studio.md)). It shows whether the boxes and contracts are right before there are many of each.

It starts `tone-session`, `tone-rack` and the editor app, each as small as this needs. It replaces [261225-studio-tone-session](../closed/261225-studio-tone-session.md).

Effects around an instrument are skipped in a track today ([261225-studio-effect-inside-track](261225-studio-effect-inside-track.md)). Fix that first.

## Done when

- [x] In the app, pressing a key plays the bass, and letting go ends it. Computer keys and keys on the screen both do.
- [x] A clip of the same notes sounds the same from the sequencer. A test renders both and compares them.
- [x] `studio render <file>` writes a WAV of it, without a browser, and it is the same sound again.
- [x] The sound goes through instrument, channel, group, return and master. A test turns each of them down and hears it.
- [x] No note hangs: not after stop, not after a tempo change, not when the window loses the keyboard.
- [x] The boxes in the code have the names and the contracts of docs/studio.md, or the page has changed.
- [ ] The owner has pressed a key and heard it.

## Log

- 2026-12-26: filed. The owner approved the design.
- 2026-12-26: built. [The app](../../../apps/studio/README.md) has the view Rack, and `yarn studio render` records the same file. All that is left is the owner's ear. What came out on the way:
  - **Sound flows by nesting, so an instrument stands inside its channel.** The design had a live room and a console side by side, joined by name. That would have needed a second way to connect sound. A pedal goes around its instrument, and an effect around its return.
  - **The old sequencer went, and was not repaired.** It planned bars ahead, so a deleted note could still play, and a held note had no end of its own. The new one looks one step ahead.
  - **The old mixer went too.** It kept its tracks in one list for the whole page, so a recording and a live studio would have shared them.
  - **`Midi` lost bend, control and `value`.** Nothing sends them.
  - **The command is in a package of its own,** `tone-analyst`, because its tools are big.
  - **Two faults of Tone.js.** It replaces every signal that is older than the audio when the browser starts it, and again after each interruption, without removing the old ones. So a first key could sound forever, and after a phone call all was louder. Fixed in `watchAudio`, for the published packages as well.
  - **The recorder gave out memory that the audio engine used again.** Comparing two recordings failed now and then.
