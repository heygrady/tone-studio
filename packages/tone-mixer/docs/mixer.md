# The mixer

`tone-mixer` decides where sound goes and how loud it is. It knows nothing about tempo, and it makes no instruments or effects: those come from [`solid-tone`](../../solid-tone/README.md).

## Parts

| Folder | Holds |
| --- | --- |
| `routing` | `Track`, `Bus`, `Send`: where the audio goes. `TrackRegistry` finds a track's controls by ID. |
| `studio` | `Studio`, `ChannelStrip`, `ReturnTrack`: level, pan, mute and solo as state |
| `devices` | `DeviceChain`, `DrumRack`, `DrumPad`, `VoiceAllocator`: an instrument and its effects as one unit |
| `presets` | 84 instruments as plain data. [How to write one](presets.md) |

| Word | Means |
| --- | --- |
| Track | A named strip. It gives its ID and its input to everything inside |
| Channel strip | Sets a track's level, pan, mute, solo and sends. It works inside a track, or anywhere with the track's ID |
| Return track | A bus with effects that several tracks send to. Soloing a track does not silence it |
| Voice allocator | Plays chords on copies of one instrument. It steals by note and has its own `VoicePool`. The one in `tone-core` serves hits |

## What must stay true

- **Sound goes from the inside out.** Every component connects to the one around it. So an effect goes around what it works on, `<Filter><Synth /></Filter>`, and never beside it. The sends arrive in a return track, so its effect goes around it: `<Reverb wet={1}><ReturnTrack id="space" /></Reverb>`.
- **Do not import `tone-sequencer`.** Share through the contexts and registries of `solid-tone`.
- **Mute with a ramp.** `safeMute` also owns the volume while it runs.
- **Mount a bus or a return track before the tracks that send to it,** or together with them.
