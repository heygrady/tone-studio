---
title: The full rig, balanced, on a fixed test loop
status: open
track: studio
created: 2026-12-26
updated: 2026-12-26
---

Drums, bass, chords, arp and lead, with their channels, the group for the rhythm, three returns, the ducker and the master. The rig is data, and both the app and the command build the studio from it.

A mix is judged on music, so this needs a loop: 16 bars, written by hand, with every part, that never changes.

Needs [261226-studio-one-sound](261226-studio-one-sound.md) and [261226-studio-tape-and-analyst](261226-studio-tape-and-analyst.md).

## Done when

- [ ] One rig for the first style plays the loop, in the app and from the command.
- [ ] The kick ducks bass and pads. Turning the ducker off is heard, and seen in the report.
- [ ] The master keeps the mix at one loudness for every rig, with no clipping.
- [ ] The six moods turn knobs through the mix engineer, slowly, and nothing jumps or clicks when they move from 0 to 1 and back.
- [ ] The profiles that the rig uses have been heard one by one. The others say that they have not.
- [ ] The app shows the rack and the console, with working knobs, faders and meters.
- [ ] The owner has judged the sound.

## Log

- 2026-12-26: filed.
- 2026-12-26: for whoever turns the 84 presets of `tone-mixer` into profiles: their knob `timbre` does nothing in any preset that is a `MonoSynth`. It moves `filter.frequency`, and the envelope of the filter writes over that. Two saws in stereo are also 3 dB louder in the middle than they were when tracks were mono.
- 2026-12-26: every profile should come to about -18 LUFS. A test of `tone-analyst` checks all that are in the list.
