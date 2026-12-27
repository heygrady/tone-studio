# Domain Review: `tone-studio` 0.5.0

`tone-studio` 0.5.0 aligns the library's public API with real-world recording
studio roles so game and web apps can wire studio-grade adaptive music in ~10
lines of code without leaking internal composition or Web Audio plumbing.

## Real-World Studio Metaphors

| Role | Package / Type | Responsibility |
| --- | --- | --- |
| **Score** | `SongSheet` (`@heygrady/tone-song`) | Self-contained musical score — carries its own sheet-local `patterns` and `progressions` (generated motifs, echoes, anchors) with fallback to a shared `Library`. |
| **Expansion** | `GenrePack` (`@heygrady/tone-song/packs`) | Curated genre bundle (`library`, `sheets`, `defaultStyle`, `blueprint`, `forms`) so third-party packs work cleanly without hardcoded style tables. |
| **Conductor** | `SongWindow` / `startSong` (`@heygrady/tone-song`, `@heygrady/tone-session`) | Composes a rolling window ahead on an independent clock, handles phrase-boundary transitions with voice-led chords, cross-key dominant turnarounds, cosine tempo glides, and reactive `setOptions`. |
| **Console** | `RigConsole` (`@heygrady/tone-session`) | Wires instruments, channel inserts, kick ducking, groups, returns, and the master bus. A/B crossfades only when the user actually switches rigs. |
| **Mix Engineer** | `MixEngineer` (`@heygrady/tone-session`) | Pluggable pure transform `(rig, { moods, phrasePhase }) => Rig` driving vertical stem layering, 8-bar arp filter sweeps, and phrase-end send throws. |
| **Director** | `MusicCue` / `cueMoods` (`@heygrady/tone-session`) | Translates high-level semantic game states (`calm`, `cruise`, `build`, `peak`, `breather`, `tension`) into calibrated mood curves. |

## Snags Eliminated in 0.5.0

1. **Production prop sprawl → `production="studio"` by default:** Callers no
   longer have to pass five opt-in flags (`humanize`, `effects`, `breathe`,
   `interlock`, `timbreDna`) to get studio-grade playback. `<Soundtrack>`
   defaults to `production="studio"`, supports `production="raw"` for pure
   deterministic note inspection, and still honors individual props as
   fine-grained overrides.
2. **Song switches rebuilding the audio graph → In-place Timbral DNA:**
   Previously, mutating `props.rig` at the top of `<Soundtrack>` caused every
   song switch to trigger an A/B `RigConsole` rebuild. Timbral DNA now runs
   in-place inside `SoundtrackRoom`, keyed off the currently playing sheet name
   + seed, gliding knobs/pans/sends smoothly while reserving A/B crossfading
   strictly for actual rig changes (e.g., `nightdrive` → `grid`).
3. **Library mutation leaks → Self-contained `SongSheet`:** Generated motif
   patterns attach directly to `sheet.patterns`, allowing seamless
   `transitionTo(generated.sheet)` without mutating or swapping the shared
   `Library`.
4. **Hardcoded synthwave mix curves → Pluggable `MixEngineer`:** Custom genres
   and apps can pass `mixEngineer={createMixEngineer({ ... })}` to
   `<Soundtrack>` without forking `tone-session`.
5. **Raw float juggling in game code → Semantic `MusicCue`:** Games can drive
   adaptive music with `cue="calm" | "cruise" | "build" | "peak" | "breather" |
   "tension"` and optionally refine individual moods via `moods={{ ... }}`.

## Wiring a Standalone App (~10 Lines)

```tsx
import { createSignal } from 'solid-js'
import { type MusicCue } from '@heygrady/tone-session'
import { nightdrive } from '@heygrady/tone-session/rigs'
import { Soundtrack } from '@heygrady/tone-session/soundtrack'
import { StingerPlayer, type StingerKind } from '@heygrady/tone-session/stingers'
import { assembleSongWithMotifs } from '@heygrady/tone-song'
import { nightdrivePack } from '@heygrady/tone-song/packs'

export function GameMusic(props: { cue: MusicCue; stinger?: { kind: StingerKind; id: number } }) {
  const [musicalKey, setMusicalKey] = createSignal('A minor')
  const { sheet } = assembleSongWithMotifs(nightdrivePack, {}, 42)

  return (
    <>
      <Soundtrack rig={nightdrive} sheet={sheet} pack={nightdrivePack} cue={props.cue} onKeyChange={setMusicalKey} />
      <StingerPlayer musicalKey={musicalKey()} trigger={props.stinger} />
    </>
  )
}
```

## 0.6.0 Additions

- **Offline / live parity (`songSession` & CLI):** `songSession` now shares
  `resolveProduction` (`production.ts`) and defaults to `production: 'studio'`
  (enabling `humanize`, `effects`, `breathe`, `interlock`, and per-song
  `mutateRig` Timbral DNA). `studio check`, `studio render`, and `studio audit`
  default to studio parity and accept `--raw` to inspect untouched clips.
- **`<Soundtrack pack={...} />` & optional `library`:** Pass a `GenrePack`
  directly (or a self-contained `SongSheet` with sheet-local `patterns`) without
  having to pass a separate `library` prop.
- **Extensible role-based `rig.layers`:** Add arbitrary extra instrument layers
  to any `Rig` (`rig.layers: Record<string, LayerTrack>`) routed by `role: Part`
  with optional `transpose` (`-24..24` semitones), full `Ducker` + `InsertChain`
  support in `RigConsole`, and role-aware `MixEngineer` + `mutateRig` support.

