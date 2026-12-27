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

- `yarn studio check packages/tone-song/library/outrun/songs/sample-1.txt` plays the whole song through the studio and reports. `--seed` and `--bars` change the take.
- `tone-rack` has a sound for each part: `gated-80s`, `rolling-saw`, `warm-pad`, `glass-pluck` and `neon-lead`. All are first guesses of an agent that cannot hear. A profile is plain data in `packages/tone-rack/src/profiles`.
- The rig is data in `packages/tone-session/src/rigs/outrun.ts`. It follows the first rough song, which the owner heard on 2026-12-26 and wants in the game. That one came from a script, which is in the history at `2c6665f`, in `scripts/rough-song`.
- The ducker, the delay beside the reverb, and the mix engineer (`packages/tone-session/src/mixEngineer.ts`), who turns `tone`, `color` and the sends by brightness, energy and space.

**Next, in this order**

1. `<Soundtrack>` for a game, in `tone-session`: endless, from `startSong` in `tone-song`, with a clock of its own that reads the time of the audio context and plans 0.3 seconds ahead. The transport of Tone.js looks only as far ahead as `lookAhead`, and a game needs that short for its own sounds. A note whose time is past is left out, its end always comes. `playing` false fades out and takes everything apart, true goes on at the same bar.
2. What it costs, on the audio thread and for each bar on the main thread. Suspects: 8 voices of the pad with 3 saws each, filters that are moved by signals all the time, and the reverb.
3. A release: changesets for all packages that a game needs, and no `private` in them.
4. After that: the balance, two takes of the sample song, the four pairs of `tone-song`, and the song in the app.

**Good to know**

- Everything can be judged by numbers: `yarn studio check <file>`. Levels of the rough song, each part alone in its place in the mix: drums -15, bass -21, chords -21, arp -20, lead -21 LUFS, the whole -15.5. The drums carry it, and the lead sits 4 to 5 dB over chords and arp when it plays.
- The rough song also had a compressor on the master: threshold -16 dB, ratio 2, attack 0.03, release 0.2. It is left out, because it costs time and changes every level. The kick is the loudest thing in the mix, and pushes the ceiling by up to 1 dB.
- There is no chorus for everybody. The knob `space` does that for each instrument.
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
