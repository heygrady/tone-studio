# Writing a component

`solid-tone` declares sounds as SolidJS components. The nesting in JSX is the audio graph: a component connects to the one around it.

The audio work belongs in [`tone-core`](../../tone-core/docs/playback.md), where an app without SolidJS can use it too. A component here reads props, calls plain code and cleans up.

Read the Solid 2 guides first. [AGENTS.md](../../../AGENTS.md#solid-2) lists them.

## Make a node

```tsx
import { createAudioNode } from '@heygrady/solid-tone/primitives'
import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'

export function Volume(props: { volume: number; children: JSX.Element }) {
  const { Provider } = createAudioNode(props, {
    factory: () => new Tone.Volume(),
    sync: (node, values) => safeRamp(node.volume, values.volume, 0.1),
  })
  return <Provider>{props.children}</Provider>
}
```

- `factory` makes the node, once.
- `sync` puts the props on it: once after it is made, then at every change. The first time, `safeRamp` jumps, because a new node is silent.
- `Provider` connects the children to it.
- The node is disposed when the component is removed.

`createInstrument` also makes the node playable by ID. `createSource` also starts and stops it by ID.

## Set a Tone.js property

Look at the setter in Tone.js before you decide.

| Kind | How | Where | Examples |
| --- | --- | --- | --- |
| Can ramp (`Signal`, `Param`) | `safeRamp(node.param, value, 0.1)` | `sync` | `volume`, `frequency`, `Q`, `wet`, `feedback`, `delayTime` |
| Plain property | `node.prop = value` | `sync` | `type`, `portamento` |
| Rebuilds its nodes | constructor option | `factory`, once | `dampening` of `Freeverb`, `rolloff` of `Filter`, `bits` of `BitCrusher` |

To change something that rebuilds nodes, mount the component again or use another one. A `Filter` after a `Freeverb` does what a moving `dampening` would.

## Rules

- **An audio error must not stop the page.** When an effect throws, Solid 2 stops every update, unless an `<Errored>` is above it. So everything that touches audio runs in `createAudioEffect`, which reports the error and goes on. `LazyAudio` catches the rest. Sounds mounted without it need an `<Errored>` of the app.
- **Children mount when they are read.** Code that needs them to be there first reads them with `children()` in its effect.
- **Do not put a Tone.js node in a store.** The store wraps it in a proxy, which Web Audio refuses. Use a signal.
- **A context that may be missing has the value `null`,** because Solid 2 reports `undefined` as an error.
- **Nothing renders for a hit.** Components mount once, and hits go to the nodes.
- **`play`, `hold` and `release` are exported here too,** so that the page and the sounds share one list of names.

## Packages on top

`./primitives` has what another package needs:

- **`RoutingContext`** is defined here, but a track provides it. So the mixer and the sequencer share a track's ID without knowing each other.
- **`InstrumentHostContext`** is for a parent that plays its instruments itself, such as `Sound` or a drum pad. The host is listed under the track, and its instruments are not.
- **The registries** find a mounted instrument or source by ID. `useInstrumentControl(() => 'lead')` returns a function. Call it when you need the instrument, because it may mount later.
