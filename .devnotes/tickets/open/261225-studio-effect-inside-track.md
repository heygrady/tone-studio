---
title: Effects inside a Track are skipped
status: open
track: studio
created: 2026-12-25
updated: 2026-12-25
---

A `Synth` inside a `Filter` inside a `Track` plays without the filter.

**Cause.** `createAudioNode` in `solid-tone` connects every node to `routing?.inputNode ?? upstream`. Inside a `Track` there is always an `inputNode`, so the synth goes straight to the track and never through the filter around it. Outside a `Track` it works. The mute of a `DeviceChain` with `muteMode="crossfade"` is skipped for the same reason.

**Probable fix.** Connect to `upstream`, which should already be the track's input for the outermost node. The comments and examples in `DeviceChain.tsx` show effects next to the instrument (`<Synth /><Filter />`). They have to go around it.

A fix changes how a mix with an effect sounds. So render the mixes before and after, and have the owner listen before it lands.

## Done when

- [ ] A test renders a synth in a filter in a track, and the high notes are quieter.
- [ ] A test mutes a `DeviceChain` with `muteMode="crossfade"` and hears silence.
- [ ] The comments, the README and [mixer.md](../../../packages/tone-mixer/docs/mixer.md) say how to nest effects.
- [ ] The owner has listened to a mix before and after.

## Log

- 2026-12-25: found during the package split. It was so before the split, and the split did not change it. To be fixed before `tone-session`.
