# Composition Architecture

`tone-studio` generates infinite, deterministic, album-grade music by separating
musical structure into six composable layers — from macro song form down to
calibrated audio gates. Every layer is deterministic from a `Seed` (using `Rng`
from `@heygrady/tone-math`, never `Math.random()`), so offline renders, unit
tests, and live browser playback stay reproducible.

```text
  Macro-Form (FormBlueprint)
       │  4 declarative 64-bar song forms (progressive, verse-chorus,
       │  ambient-drift, driving-opener)
       ▼
  Meso-Form (Progressions & Cadences)
       │  8-bar Antecedent/Consequent periods, modal interchange,
       │  varying harmonic rhythm (slow 2-bar swells → 2-chord climbs)
       ▼
  Motif Engine & Pattern Layers
       │  Deterministic 2-bar motifs transformed into 8-bar A/B lead hooks
       │  with barline anticipation push & tendency-tone suspensions
       ▼
  Micro-Interlocking & Performance
       │  Melody-aware chord voicing, lead-arp hocket, kick-locked bass,
       │  arrangement breathing (pocket drops), groove humanization,
       │  automated transition risers & sub-boom impacts
       ▼
  Per-Song Timbral DNA & Mixing Console
       │  Bounded per-song rig fingerprinting (`mutateRig`), performed
       │  8-bar filter sweeps & phrase-end throws, equal-power A/B rig
       │  crossfading, and key-locked stingers
       ▼
  Calibration Gates (`@heygrady/tone-analyst`)
          LUFS range, stereo width, crest factor, lead rest ratio,
          dynamic arc, interlock clearance metrics, and DNA spread checks
```

## 1. Macro-Form (`FormBlueprint`)

`@heygrady/tone-song` replaces single-template song generation with four
declarative 64-bar form blueprints (`FORM_NAMES` in `src/forms.ts`):

- **`progressive`**: Classic slow-burn electronic arc (`intro 8 → build 8 →
  cruise 16 → breakdown 8 → peak 16 → outro 8`).
- **`verse-chorus`**: Punchy A-B-A-B vocal/melodic form (`intro 4 → verse-a 8 →
  chorus-a 12 → verse-b 8 → breakdown 8 → chorus-b 16 → outro 8`, 4-bar phrase
  grid).
- **`ambient-drift`**: Spacious planetary/menu arc (`drift-a 16 → swell 16 →
  drift-b 16 → glow 16`).
- **`driving-opener`**: Immediate high-energy action arc (`pickup 4 → drive 16 →
  lift 8 → drop-break 4 → peak 16 → drive-out 16`).

`assembleSong` and `assembleSongWithMotifs` accept an optional `form?: FormName`
and select an idiomatic default from the style and seed when omitted.

## 2. Meso-Form (Antecedent/Consequent Cadences & Harmonic Rhythm)

Harmonic progressions carry both **cadential tension** and **harmonic rhythm**:

- **8-bar Antecedent/Consequent periods**: Bars 1–4 end on an unresolved half
  cadence (`V`, `Vsus4`, `VII`); bars 5–8 resolve via an authentic (`V7 → i`) or
  deceptive (`V → VI`) cadence.
- **Modal interchange**: Borrowed harmonies (`iv`, `bVI`, `V7`) add emotional
  lift without leaving the home key.
- **Harmonic rhythm contrast**: Slow 2-bar sustained harmonies anchor `intro`
  and `breakdown` sections, while 1-bar and 2-chords-per-bar climbs accelerate
  into `chorus` and `peak` drops.

## 3. Micro-Interlocking & Performance

Rather than stacking independent patterns blindly, `@heygrady/tone-song`
provides opt-in structural interlocking (`interlock: true`), arrangement
breathing (`breathe: true`), groove humanization (`humanize`), and transition
FX (`effects: true`) on `ComposeOptions` and `StartSongOptions`:

- **Melody-aware chord voicing**: Any chord tone within 2 semitones of or above
  an active lead note is transposed down an octave (within `RANGES.chords`),
  framing the melody from underneath with clean register separation.
- **Lead-arp hocket**: When `lead` attacks on a step, colliding `arp` attacks on
  that exact step are suppressed or shifted so the arp weaves rhythmically into
  the lead's rests.
- **Kick-locked bass**: Bass notes lock tightly with kick downbeats (`+8` punch)
  or sit cleanly in complementary off-beat pockets without muddying kick hits.
- **Arrangement breathing**: `breathe: true` adds lead/arp velocity ducking and
  2-beat pre-drop pocket drops right before `lift`/`peak` entries.
- **Transition FX**: `effects: true` emits deterministic MIDI triggers for
  `riser-fx` — 2-bar noise risers (`60`), 1-bar reverse-cymbal swells (`62`),
  and drop downbeat sub-booms (`48`).

## 4. Per-Song Timbral DNA (`mutateRig`)

`@heygrady/tone-session` exports `mutateRig(rig, seed, strength = 1)` from both
`@heygrady/tone-session` and `@heygrady/tone-session/rigs` (Tone.js-free):

- Applies subtle, strictly bounded per-song offsets using deterministic `Rng`:
  - Per-part knobs: `tone ±0.08`, `color ±0.08`, `decay ±0.06` (clamped `0..1`).
  - Spatial staging: `arp.pan ±0.12`, `lead.pan ±0.08`, sends `±1.5 dB`.
  - Room fingerprint: `returns.reverb.decay ±0.45s` (`1.6..4.2s`),
    `returns.delay.feedback ±0.05` (`0.2..0.42`).
- **Safety invariants**: `master.level`, `drums.channel.level`,
  `bass.channel.level`, and `drums`/`bass` center pan (`0`) are never mutated,
  keeping loudness and low-end mono focus rock-solid.

Passing `timbreDna={true}` (or a strength `0..1`) to `<Soundtrack>` fingerprints
each active sheet + seed automatically and crossfades smoothly between songs via
equal-power A/B rig slots.

## 5. Pluggable Genre Packs (`@heygrady/tone-song/packs`)

Each genre pack conforms to the `GenrePack` contract (`{ name, library, sheets,
defaultStyle }`). Consumers import curated packs from
`@heygrady/tone-song/packs` (`nightdrivePack`, `gridPack`, `outrunPack`,
`ambientPack`, or `PACKS`) without coupling to raw file paths.

## 6. Calibration Gates (`@heygrady/tone-analyst`)

Every sound profile, rig, and composition rule is verified objectively in CI and
via `yarn studio audit --all-rigs`:

- **Profile loudness**: All profiles calibrate within `-20..-16 LUFS`.
- **Mix targets**: Catalog loudness spread (`<= 4.5 dB`), stereo width, crest
  factor, lead rest ratio (`0.15..0.75`), and dynamic arc (`>= 1.5 dB`).
- **Interlock metrics**: `computeInterlockMetrics` measures
  `leadArpCollisionRatio`, `melodyChordClearance` (`>= 2` semitones), and
  `kickBassLockRatio`.
- **DNA stability**: `checkDnaSpread(loudnesses, maxSpreadDb = 3.0)` guards
  against loudness drift across mutated rig seeds.

## Adopting in a Standalone App

```tsx
import { nightdrive } from '@heygrady/tone-session/rigs'
import { Soundtrack } from '@heygrady/tone-session/soundtrack'
import { StingerPlayer } from '@heygrady/tone-session/stingers'
import { assembleSongWithMotifs } from '@heygrady/tone-song'
import { nightdrivePack } from '@heygrady/tone-song/packs'
```

1. Generate a per-visit song (or playlist) with `assembleSongWithMotifs` using a
   `GenrePack` library and an optional `form`.
2. Mount `<Soundtrack>` inside your app's music bus with `effects`, `breathe`,
   `interlock`, `humanize`, and `timbreDna` enabled, forwarding `onKeyChange` to
   `<StingerPlayer>` so UI/gameplay stingers stay locked to the active key.
3. Switch `targetSheet`, `style`, or `rig` reactively — `<Soundtrack>` handles
   phrase-boundary harmonic transitions, cosine tempo glides, and equal-power
   A/B rig crossfades automatically.
