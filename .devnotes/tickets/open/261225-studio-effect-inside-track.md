---
title: Effects inside a Track are skipped
status: open
track: studio
created: 2026-12-25
updated: 2026-12-26
---

A `Synth` inside a `Filter` inside a `Track` plays without the filter.

**Cause.** `createAudioNode` in `solid-tone` connects every node to `routing?.inputNode ?? upstream`. Inside a `Track` there is always an `inputNode`, so the synth goes straight to the track and never through the filter around it. Outside a `Track` it works. The mute of a `DeviceChain` with `muteMode="crossfade"` is skipped for the same reason.

**Probable fix.** Connect to `upstream`, which should already be the track's input for the outermost node. The comments and examples in `DeviceChain.tsx` show effects next to the instrument (`<Synth /><Filter />`). They have to go around it.

A fix changes how a mix with an effect sounds. So render the mixes before and after, and have the owner listen before it lands.

## Done when

- [x] A test renders a synth in a filter in a track, and the high notes are quieter.
- [x] A test mutes a `DeviceChain` with `muteMode="crossfade"` and hears silence.
- [x] The comments, the README and [mixer.md](../../../packages/tone-mixer/docs/mixer.md) say how to nest effects.
- [ ] The owner has listened to a mix before and after.

## Log

- 2026-12-25: found during the package split. It was so before the split, and the split did not change it. To be fixed before `tone-session`.
- 2026-12-26: fixed as planned: a node connects to the component around it, and to nothing else. What else came out:
  - The volume of a drum pad and of a drum rack did nothing inside a track, for the same reason. They work now, and a test hears it.
  - The examples for return tracks were wrong as well. An effect inside a return track has no input, so it was silent, also outside of tracks. The effect goes around the return track, where the sends arrive.
  - The default mute of `DeviceChain` ("advisory") asks each effect to mute itself. No effect does, so it mutes nothing.
  - One mix was recorded before and after. It waits for the owner's ear, and is all that is left here.
- 2026-12-26: two more reasons why an effect was not heard as it should, both fixed. A track, a bus and a drum pad made everything mono, so a chorus lost its width there. And `Chorus` never moved, because Tone.js wants it started. The tests can now record in stereo.
- 2026-12-26: measured with `tone-analyst`, the mix has 13 dB less highs than before, because its filters work now, and is twice as wide. It was also 3 dB louder, so there is a version at the same loudness to compare with.
