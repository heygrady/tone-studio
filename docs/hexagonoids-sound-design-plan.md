# Hexagonoids Game Sound Design — Audit & Build Plan

> Read-only audit of `apps/hexagonoids/src/components/hexagonoids/{sound,music}/` and `packages/hexagonoids-engine/src/features/engine/{hooks,types}.ts`. No files in `hexagonoids-directions` were modified.

---

## 1. Current Audio Inventory

### A. Gameplay SFX (`sound/Sounds.tsx` + `sound/gameAudio.ts` + `sound/useGameSounds.ts`)

All 9 `SoundId`s are pre-allocated `@heygrady/solid-tone` `<Sound>` pools (zero per-shot `new Tone.*` churn):

| `SoundId` | Voices | Synthesis | Trigger | Bus / Spatial / Cooldown |
| --- | --- | --- | --- | --- |
| `shot` | 6 | `MembraneSynth` (square, 600→60 Hz, 0.15s) | `onPicture` diff of `ship.firedAt` | Transient sub-bus; mono; **no pitch jitter, no cooldown**. |
| `other-shot` | 3 | Same as `shot` | `onPicture` diff of rival `firedAt` | `loudnessAt` scalar (`EARSHOT = 28°`); 35ms per-ID cooldown; mono. |
| `rock-break-large` | 6 | `MembraneSynth` (440→27.5 Hz) + pink noise LP 100 Hz (0.8s dec) | `onCollision` (`bullet-rock`) | Long tail; **no `playOwn` cooldown** (cluster blasts stack). |
| `rock-break-medium` | 6 | Same (523→32.7 Hz) | `onCollision` (`bullet-rock`) | Same. |
| `rock-break-small` | 6 | Same (659→41.2 Hz) | `onCollision` (`bullet-rock`) | Same. |
| `ship-destroyed` | 2 | `MembraneSynth` (262→16.4 Hz, 3s rel) + white noise LP 1.5 kHz | `onCollision` (`ship-rock`/`ship-ship`/`bullet-ship`) | Same sound for rock crash, ship ram, or bullet kill. |
| `other-ship-destroyed` | 2 | Same as `ship-destroyed` | `onCollision` (rival ship) | Scalar `loudnessAt` + 35ms cooldown unless player killed it. |
| `thruster` | 1 | `NoiseSynth` (pink) → LP 600 Hz (static) | `onPicture` `thrustPressedAt != null` | Continuous bus; **static cutoff** (no speed/boost mod). |
| `other-thruster` | 1 | Same, `-12 dB` | Binary `isEngineNear` (`> LOUDEST/2`) | Single shared voice for all rival ships. |

### B. Menu UI SFX (`sound/menuSounds.ts`)
- `playMenuTick` (sine 880→920 Hz, 18ms, `-22 dB`, **45ms cooldown**): called in `GameMenu.tsx:38`, `MenuRow.tsx:74`.
- `playMenuSelect` (triangle C5→G5, 45ms, `-18 dB`, no cooldown): called in `MenuRow.tsx:30`.
- `playMenuBack` (triangle G4→D4, 45ms, `-20 dB`, no cooldown): called in `MenuRow.tsx:29`.

### C. Music & Stingers (`music/GameMusic.tsx`, `MusicRoom.tsx`, `Song.tsx`, `useMoods.ts`)
- **Soundtrack**: `<DjSoundtrack>` inside `<MusicRoom>` (`<GameMixBus paused duckBy={sounds} ...>`), WASM synth with Web Audio fallback, 7 synthwave stations across 11 worlds, 1s `useMusicDirector` loop driving `moods`, `cue`, `track`, `transitionStyle`, `worldId`.
- **Stingers**: `<StingerPlayer>` (`@heygrady/tone-session/stingers`) key-locked to `activeKey`, beat-quantized to `activeTempo`, 2.5s per-kind cooldown:
  - `levelUp` on `title|over → playing`
  - `death` on `→ over`
  - `victory` on `sub → 'initials'`
  - `danger` on entering `peak|tension` cue during play
  - `pickup` on `worldId` change (world warp — overloaded!)

---

## 2. Bus Routing, Node-Churn & Gap Findings

1. **Self-ducking sidechain bug (`sound/Audio.tsx:18–24` + `music/GameMusic.tsx:167–175`)**:
   - `TransientSounds` and `<GameMusic>` sit inside the **same** `<Gain gain={1}>`. `sounds = useUpstream()` captures that parent, so `<MusicRoom duckBy={sounds}>` ducks music against *itself* plus SFX (and `GameMusic` has no separate SFX-only sidechain tap).
   - **Fix**: Split into sibling `<Gain>` buses: `sfxBus` (transients + optional peak limiter) feeds `MusicRoom`'s `duckBy={sfxBusRef}` cleanly, while `musicBus` goes straight to `<Destination>` untouched by SFX limiting.
2. **Menu SFX bypass volume bus & churn nodes (`sound/menuSounds.ts:27–62`)**:
   - Creates a fresh `OscillatorNode` + `GainNode` per hover/click/back and calls `Tone.connect(gain, Tone.getDestination())` directly — ignoring `<Gain>` volume bus, mute state nuances, and `<GameMixBus>`.
   - **Fix**: Replace with a tiny pre-allocated pooled `solid-tone` `<Sound>` trio (or cached persistent oscillators gated by gain) routed into the UI/SFX bus, with cooldowns on all three actions.
3. **Stingers bypass `<MusicRoom>` (`music/GameMusic.tsx:189–196`)**:
   - `<StingerPlayer>` is a sibling of `<MusicRoom>` inside `<Destination>`, so stingers play dry/unmuffled while paused and skip `<FadeIn>`.
   - **Fix**: Place `<StingerPlayer>` inside `<MusicRoom>` (or an explicit sub-bus with pause muffle) so pause/mute feels cohesive.
4. **Unused `EngineHooks` (`packages/hexagonoids-engine/src/features/engine/hooks.ts:4–10`)**:
   - `onScoreChanged`, `onPlayerDied`, `onPlayerRegenerated`, and `onGameOver` already exist in the engine and are **completely unwired** in `useGameSounds.ts`!
5. **No own-action cooldown / tail capping (`sound/useGameSounds.ts:48–50`)**:
   - `playFrom` has a 35ms cooldown, but `playOwn` has **none**. A single spread or double hit can trigger identical `rock-break-*` voices on the same frame with 0.8–1.0s overlapping tails.
6. **Zero spatial panning or variation**:
   - All shots and explosions are dead-center mono with identical pitch/timbre every trigger; `loudnessAt` computes only scalar dot-product distance.
7. **Unused engine context**:
   - `ship-rock` vs `ship-ship` vs `bullet-ship` all trigger the same `ship-destroyed` sound.
   - Note: Hexagonoids currently has **no boss/pickup/shield entities** in `EntityType = 'ship' | 'rock' | 'bullet'` — do **not** invent unbacked triggers; design hooks for future `pickup` / `boss` only as optional event IDs.

---

## 3. Prioritized Sound-Design Catalog

### P0 — Core Arcade Feel (Zero Engine Changes Needed)
| Event | Sound Design | Trigger | Notes |
| --- | --- | --- | --- |
| **Player shot variation** | Slight pitch jitter (±4%) + subtle velocity variation (0.85–1.0) + 40ms cooldown | `shot` | Breaks machine-gun fatigue instantly. |
| **Rival shot panning** | Stereo pan from camera-right dot product (`-0.7..+0.7`) + distance LP rolloff | `other-shot` | Immediate spatial awareness on a sphere. |
| **Dynamic thruster bed** | Continuous pink noise + faint sub sine (55–90 Hz) with LP cutoff tracking ship speed (`400 → 1400 Hz`) | `thruster` | Feels alive as momentum builds. |
| **Retro-brake / ignition burst** | Short 90ms filtered air-puff (`1200 → 400 Hz`) on thruster press edge | `thruster-ignite` | Tactile impulse feel on taps. |
| **Tiered rock shatter + cooldown** | Keep L/M/S pitch tiers; add ±6% pitch jitter, tighten release tails (`0.45–0.7s`), add 35ms `playOwn` cooldown + stereo pan | `rock-break-*` | Clean mix during dense asteroid fields. |
| **Distinct collision impacts** | Separate crisp metallic crunch for `ship-ship` vs rocky boom for `ship-rock` vs plasma pop for `bullet-ship` | `onCollision` | Clearer feedback in Arena mode. |
| **Respawn / regeneration** | Rising harmonic sweep (220→660 Hz shimmer, 0.35s) | `onPlayerRegenerated` | Existing engine hook — zero churn. |

### P1 — Key-Locked Musical Feedback & UX Polish
| Event | Sound Design | Trigger | Notes |
| --- | --- | --- | --- |
| **Score / combo chimes** | Key-locked pentatonic blip rising across rapid kills (`activeKey` scale degree, resets after 1.6s idle) | `onScoreChanged` | Existing engine hook; rewards skill rhythmically. |
| **Score milestone fanfare** | Short 2–3 note `activeKey` arpeggio (reusing `<StingerPlayer>` cooldown) | `onScoreChanged` threshold (e.g. every 1000 pts) | Replaces overloaded `pickup` feel. |
| **World-warp whoosh** | Wide bandpass sweep + sub drop + subtle `activeKey` chord shimmer on planet switch | `worldId` change | Separate from item `pickup` stinger. |
| **Menu SFX on bus** | Move tick/select/back to pooled `<Sound>` voices on UI bus + 45ms cooldown on all 3 | `GameMenu` / `MenuRow` | Eliminates node churn & obeys volume/pause. |
| **Map orbital hover/lock** | Soft glassy ping (pan/pitch mapped to world `AIRS.brightness`) | World map focus/select | Gives each of the 11 planets sonic identity. |
| **Pause / resume transition** | Soft muffled click + existing `MusicRoom` LP glide (600 Hz, -8 dB) | `paused()` toggle | Route stingers inside `MusicRoom` too. |

### P2 — Spatial, Peril & Future-Ready Polish
| Event | Sound Design | Trigger | Notes |
| --- | --- | --- | --- |
| **Peril proximity pulse** | Subtle muted low heartbeat (55 Hz, `-20 dB`) gated by `perilAround()` > 0.75 | `useMusicDirector` peril signal | Reinforces danger cue without harsh alarm. |
| **Rival ship spatial panning** | Per-event stereo panner on `other-shot` and `other-rock-break` | `onPicture` / `onCollision` | True spherical arena awareness. |
| **Future `pickup` / `boss` hooks** | Reserve `SoundId` slots for shield hit, pickup chime, boss weak-point crack (do **not** wire until engine adds entities) | Future engine hooks | Clean extension path. |

---

## 4. Zero-Churn Audio Architecture

```text
Game Loop (onPicture / EngineHooks)
   │  (pure callbacks, zero Tone allocations, 35–45ms per-ID cooldowns)
   ▼
sound/sfxPool.ts  ── pre-allocated solid-tone <Sound voices={N}> + optional StereoPannerNode pool
   ├── sfxBus (Gain → optional Soft Limiter) ──► Destination
   │      ├── Transient combat SFX (shots, breaks, collisions, respawn)
   │      ├── Key-locked score/combo chimes (reading activeKey)
   │      └── Pooled UI/Menu SFX (tick, select, back, map ping)
   ├── continuousBus (Gain) ──► Destination
   │      └── Modulated thruster bed (LP cutoff + sub gain) + ignition puff
   └── sidechainTap (sfxBus only!) ──► <MusicRoom duckBy={sfxBus}>
                                           ├── <DjSoundtrack /> (WASM)
                                           └── <StingerPlayer />
```

### Hard Constraints (60fps + WASM Music)
- **Zero `new Tone.*` / `createOscillator()` per trigger** — reuse pre-allocated voice pools (including menu SFX).
- **Zero React/Solid signal writes inside `onPicture` for shots/impacts** — call imperative pool triggers directly.
- **Keep `sfxBus` and `musicBus` strictly separate** so `<MusicRoom>` ducks music only on real combat transients (never on itself), and music stays outside the SFX limiter.
- **Bounded polyphony**: max 6 shots, 6 rock breaks (shortened release tails), 3 rival shots, 2 ship explosions, 1 thruster bed per side.
- **Deterministic & safe**: optional pitch jitter uses a tiny seeded PRNG (no `Math.random()` if tests expect determinism).

---

## 5. Clean 3-Lane Neon Implementation Plan

Zero file overlap between lanes:

### Lane 1 — Bus Topology & Zero-Churn Menu/SFX Foundation (`sound/Audio.tsx`, `sound/menuSounds.ts`, `music/GameMusic.tsx`)
- [ ] Split `Audio.tsx` into true sibling `sfxBus` and `musicBus` (pass `sfxBus` into `MusicRoom` `duckBy` so music never ducks against itself).
- [ ] Move `<StingerPlayer>` inside `<MusicRoom>` so pause muffle applies consistently.
- [ ] Refactor `menuSounds.ts` to use pre-allocated pooled voices routed into the SFX/UI bus with cooldowns on tick, select, and back.
- [ ] Add unit test verifying volume/mute gating, cooldowns, and zero per-call oscillator allocation.

### Lane 2 — Core Arcade Feel & Unused Engine Hooks (`sound/Sounds.tsx`, `sound/gameAudio.ts`, `sound/useGameSounds.ts`)
- [ ] Add pitch/velocity variation, `playOwn` cooldowns (35–40ms), and tightened rock-break release tails.
- [ ] Distinguish `ship-ship`, `ship-rock`, and `bullet-ship` impact voices.
- [ ] Add speed-modulated `thruster` LP cutoff + `thruster-ignite` burst puff.
- [ ] Wire unused `EngineHooks`: `onPlayerRegenerated`, `onScoreChanged` (key-locked combo chimes using `activeKey`), and `onGameOver`.

### Lane 3 — Spherical Spatialization & World Identity (`sound/loudness.ts`, map/HUD cues)
- [ ] Extend `loudness.ts` with `spatialAt(ear, rightAxis, place) → { gain, pan, cutoffHz }`.
- [ ] Apply subtle stereo pan (`-0.7..+0.7`) and distance lowpass to rival shots and rock breaks.
- [ ] Add subtle world-warp shimmer on planet switch + orbital hover ping pitched by `AIRS.brightness` + optional peril low-pulse cue.
