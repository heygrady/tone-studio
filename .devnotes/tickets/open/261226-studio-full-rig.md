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

## Where this stands

For whoever goes on, also without having been here. Kept up to date with every commit.

**Done**

- `tone-rack` has a sound for each part: `gated-80s`, `rolling-saw`, `warm-pad`, `glass-pluck` and `neon-lead`. All are first guesses of an agent that cannot hear. A profile is plain data in `packages/tone-rack/src/profiles`.
- The ducker: `Ducker` in `tone-mixer` goes around an instrument, and the drum machine has an output that goes up and down with the kick. `channel.duck` in a session says how far, in dB.
- A first rough song, made by [a script](../../../scripts/rough-song/rough.mjs) with its own mix. It is the state that the owner heard on 2026-12-26 and wants in the game. Its first comment has the command.

**Next, in this order**

1. The rig of the script as data, and `studio render <song.txt>`.
2. `<Soundtrack>` for a game: endless, with a clock of its own that reads the time of the audio context and plans 0.3 seconds ahead. The transport of Tone.js looks only as far ahead as `lookAhead`, and a game needs that short for its own sounds. A note whose time is past is left out, its end always comes. `playing` false fades out and takes everything apart.
3. What it costs, on the audio thread and for each bar on the main thread.
4. A pull request: changesets for all packages that a game needs, and no `private` in them.
5. After that: the balance, two takes of the sample song, the four pairs of `tone-song`, and the song in the app.

**Good to know**

- Everything can be judged by numbers: `yarn studio check <file>`. Levels of the rough song, each part alone in its place in the mix: drums -15, bass -21, chords -21, arp -20, lead -21 LUFS, the whole -15.5. The drums carry it, and the lead sits 4 to 5 dB over chords and arp when it plays.
- What the script does and a session cannot yet: a delay of three steps that also goes into the reverb, nothing below 250 Hz in the reverb, a compressor on the master (threshold -16 dB, ratio 2, attack 0.03, release 0.2), and moods that move `tone` of all synths and both returns.
- `findMoods` is cheap, so a mood can be read at every step.
- Tone.js: in a recording `Tone.immediate()` is always 0, so a knob that is turned later would be heard from the start. The rack has `rightNow()` for it.
- Tone.js: connecting an envelope to a parameter sets that parameter to 0 first. The ducker goes through a `Gain`, which only adds.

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
