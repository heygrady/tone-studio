# The mixer

`tone-mixer` decides where sound goes and how loud it is. It never sees a note.

## Parts

| Folder | Holds |
| --- | --- |
| `console` | `Console`, `Channel`, `Group`, `Return`, `Master`, and `createMeter` |
| `devices` | `DeviceChain`, `DrumRack`, `DrumPad`, `VoiceAllocator`: instruments, until `tone-rack` has its own |
| `presets` | 84 instruments as plain data. [How to write one](presets.md) |

Every strip is the same fader with level, pan and mute (`strip.ts`).

## What must stay true

- **Sound goes from the inside out.** Every component connects to the one around it. So an effect goes around what it works on, `<Filter><Synth /></Filter>`, and never beside it. The sends arrive in a return, so its effect goes around it: `<Reverb wet={1}><Return name="reverb" /></Reverb>`.
- **Everything goes through the master.** Its ceiling rounds off what comes near -1 dBFS. Above 0 dBFS on the way in, it clips. `MASTER.fader` is the place before the ceiling, and shows how hard the mix pushes.
- **Sends come after the fader.** A quieter channel sends less, and a muted one sends nothing.
- **Stereo stays stereo.** `Tone.PanVol` and `Tone.Channel` make sounds mono, unless they are made with `channelCount: 2`.
- **A fader glides.** Levels and pans change with `safeRamp`, and so does a mute.
- **Order does not matter.** A return may be mounted before or after the channels that send to it.
- **Do not import `tone-sequencer` or `tone-rack`.** `tone-session` puts them together.
