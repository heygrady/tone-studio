# @heygrady/tone-mixer

The console of [the studio](../../docs/studio.md): channels, groups, returns and the master, for SolidJS and Tone.js. It is private to this repository. To play sounds without a mixer, use [`@heygrady/solid-tone`](../solid-tone/README.md).

Sound goes in and sound comes out. It knows no notes and no tempo.

## The strips

- **`Channel`**: one for each sound, with level, pan, mute and sends
- **`Group`**: channels that are mixed together
- **`Return`**: where the sends arrive, for an effect that all channels share
- **`Ducker`**: goes around an instrument, and pushes it down with every kick
- **`Master`**: the way to the speakers. It lets nothing past -1 dBFS
- **`Console`** goes around all of them, so that they find each other by name

## Usage

```tsx
import { Filter, Reverb, Synth } from '@heygrady/solid-tone/components'
import {
  Channel,
  Console,
  Group,
  Master,
  Return,
} from '@heygrady/tone-mixer'

export const Mix = () => (
  <Console>
    <Master level={-3}>
      <Reverb decay={2.5} wet={1}>
        <Return name="reverb" />
      </Reverb>
      <Group name="rhythm">
        <Channel name="bass" level={-6} sends={{ reverb: -20 }}>
          <Filter frequency={1200}>
            <Synth id="bass-synth" />
          </Filter>
        </Channel>
      </Group>
    </Master>
  </Console>
)
```

An effect goes around what it works on: around the synth, or around the return where the sends arrive. Beside it, it does nothing. [How the mixer works](docs/mixer.md) has the other rules.

`useConsole().outputs()` has what leaves each strip, by its name. Read its level with `createMeter`.

## Dual-deck DJ mixing

- **`DeckIsolator`**: 3-band 4th-order Linkwitz-Riley kill EQ (`250 Hz` / `2500 Hz`), bipolar Color FX filter, and fader
- **`DeckMixer`**: permanent 2-slot A/B `<DeckIsolator>` bus with equal-power crossfader and `computeDeckTransition` choreography
- **`createDeckMixer`**: pure state machine (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`, symmetric `B -> A`) synchronized to a shared `Clock`
- **`PreDelay`**: fixed-time pre-delay for reverb return strips

## Installation

```json
"dependencies": { "@heygrady/tone-mixer": "workspace:^" }
```

## License

[MIT](../../LICENSE)
