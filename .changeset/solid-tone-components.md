---
"@heygrady/solid-tone": major
---

`solid-tone` is now only the SolidJS side of `@heygrady/tone-core`.

- New: `Sound` and `LazyAudio`, with `play`, `hold` and `release`. The main entry has these and does not load Tone.js.
- Instruments, effects, sources, `AudioRoot` and the hooks are in `@heygrady/solid-tone/components`.
- `createAudioNode`, `createInstrument`, `createSource`, the contexts and the registries are in `@heygrady/solid-tone/primitives`.
- `safeRamp`, `safeMute`, `safeSet` and the control types are in `@heygrady/tone-core/nodes`.
- Removed: tracks, buses, devices, presets, the sequencer, the transport, the generators, the conductor and the planner. The mixer and the sequencer live on in the private packages `tone-mixer` and `tone-sequencer`.
- Removed: `AudioRegistry`. Use `InstrumentRegistry` or `SourceRegistry`.
- It needs Solid 2: `solid-js` and `@solidjs/web` are peers.
- Props take values, not accessors. Write `volume={volume()}`.
- `createAudioNode`, `createInstrument` and `createSource` take the props first: `createAudioNode(props, { factory, sync })`.
- `useInstrumentControl` and `useSourceControl` take the ID as a function and return a function.
- `CrossFade` takes its two sounds as `a` and `b`.
- An audio error is logged and never stops the page.
- ES modules only, for Node 24.
