# @heygrady/tone-session

[The whole studio](../../docs/studio.md), plugged together from a file, for SolidJS and Tone.js. It is private to this repository. To play single sounds from events, use [`@heygrady/solid-tone`](../solid-tone/README.md).

It joins the control room ([`tone-sequencer`](../tone-sequencer/README.md)), the live room ([`tone-rack`](../tone-rack/README.md)) and the console ([`tone-mixer`](../tone-mixer/README.md)). It makes no sound of its own.

## A session

A session is plain data: the notes, what plays them, and where every knob and fader is. An app, an agent and the tape machine all work on the same file. [`one-bass.json`](../../library/sessions/one-bass.json) is a complete one.

```json
{
  "tempo": 104,
  "clips": [
    {
      "part": "bass",
      "bars": 1,
      "notes": [{ "step": 0, "length": 2, "note": 33, "loudness": 100 }]
    }
  ],
  "rig": {
    "parts": {
      "bass": {
        "profile": "rolling-saw",
        "knobs": { "tone": 0.6 },
        "channel": {
          "level": -4,
          "group": "rhythm",
          "duck": 6,
          "sends": { "reverb": -24 }
        }
      }
    },
    "groups": { "rhythm": { "level": 0 } },
    "returns": { "reverb": { "level": 0, "decay": 1.8 } },
    "master": { "level": 0 }
  }
}
```

| Field | What it is | If it is left out |
| --- | --- | --- |
| `tempo` | Beats per minute, 40 to 240 | |
| `clips` | The notes of a part. Clips of the same part play one after the other | |
| `step`, `length` | In steps. A step is a sixteenth, a bar has 16, and a clip starts at 0 | |
| `note`, `loudness` | As in MIDI. 60 is middle C. Loudness is 1 to 127 | |
| `rig.parts` | The instrument and the channel of each part | |
| `profile` | A sound from [`tone-rack`](../tone-rack/README.md#profiles) | |
| `knobs` | `tone`, `decay`, `color` and `space`, from 0 to 1 | 0.5, 0.5, 0, 0 |
| `level`, and each send | In dB, -60 to 12 | level 0, no send |
| `channel` | `level`, `pan` from -1 to 1, `mute`, `group`, `sends`, and `duck`: how far each kick pushes it down, in dB | in the middle, straight to the master, no duck |
| `returns.reverb` | The one room for all parts. `decay` is in seconds | 2.5 seconds |
| `returns.delay` | The one echo for all parts: `steps` to the next echo, `feedback` from 0 to 0.9, and `reverb`, how much of it goes into the room | 3 steps, 0.35, -12 dB |
| `moods` | `energy`, `brightness` and `space` from 0 to 1, for the start of each bar. The mix engineer turns knobs by them: 0.5 leaves all as the rig has it | nothing moves |

`readSession(data)` reads one. It returns the `session`, complete, or `errors` that say where they are: `rig.parts.bass.knobs.tone is more than 1, and is 2`.

## From a song sheet

`songSession(sheet, library, rig)` has a song from [`tone-song`](../tone-song/README.md) composed and makes a session of it. `@heygrady/tone-session/rigs` has a rig for each style, without loading Tone.js.

```ts
import { songSession } from '@heygrady/tone-session'
import { outrun } from '@heygrady/tone-session/rigs'
import { library, sheets } from '@heygrady/tone-song/outrun'

const [sheet] = sheets
export const session = sheet && songSession(sheet, library, outrun, { seed: 7 })
```

## Play it

```tsx
import { AudioRoot } from '@heygrady/solid-tone/components'
import { Studio } from '@heygrady/tone-session'

export const Player = (props) => (
  <AudioRoot>
    <Studio session={props.session} playing={props.playing} />
  </AudioRoot>
)
```

Give it a store, and a change to a note, a knob or a fader is heard at once. Inside `Studio`:

- **`usePatchBay()`** is where a keyboard sends its MIDI.
- **`useConsole()`** from `tone-mixer` has what leaves each strip, for meters.

## Record it

`record(session)` is the tape machine. It plays the clips once, faster than real time and without speakers, and returns samples: the mix, each channel alone, and the mix before the ceiling. The same session always gives the same tape. In Node, use the [`studio` command](../tone-analyst/README.md).

## Installation

```json
"dependencies": { "@heygrady/tone-session": "workspace:^" }
```

## License

[MIT](../../LICENSE)
