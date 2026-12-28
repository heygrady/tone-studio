# RFC: AudioWorklet + WASM Synth Core & `SynthEngine` Capability Matrix

- **Status:** Draft (for architecture review)
- **Scope:** `@heygrady/tone-rack`, `@heygrady/tone-session`
- **Problem:** A Web Audio node-graph synth (`Tone.FatOscillator` + per-voice `Filter` + `LFO`) hits browser audio-thread overhead around ~64 continuously running oscillators. Lush unison patches (`7-osc supersaw`, `16-voice analog brass`, *Tron*-scale string stacks) need a clean architectural separation between **musical patch intent** and **engine delivery** — plus a clear path to `AudioWorklet` + WASM DSP without breaking Vite/Astro bundling or `tone-studio`'s deterministic, zero-magic-path principles.

---

## 1. Recommendation (TL;DR)

Adopt a **3-tier `SynthEngine` delivery stack** behind a single `SoundEngineBudget` contract:

1. **Now (`1.x` default):** `web-audio-graph` (Tone.js) paired with fixed O(1) Roland Juno/Solina 3-tap BBD `createEnsemble` — zero worklet setup, zero extra payload, stays cleanly under 64 oscillators across all 5 built-in rigs.
2. **Next (highest ROI, zero new toolchain):** `multisample-baked` — pre-render ultra-lush unison/ensemble notes once via `OfflineAudioContext` into a cached stereo `AudioBuffer` bank played by `<Sampler>` (1 buffer source per voice regardless of whether the baked patch had 7 or 128 oscillators!).
3. **Future (`2.0` opt-in engine):** Custom **Rust `no_std` → `wasm32-unknown-unknown`** inside a single `AudioWorkletProcessor` (`wasm-va-supersaw` first, then `wasm-fm-dx`). Zero runtime dependencies, tiny binary (~20–40 KB gzipped), deterministic SIMD/scalar math, full control over PolyBLEP supersaws, ZDF ladder filters, and voice stealing in **1 Web Audio node**.

---

## 2. AudioWorklet + WASM Toolchain Comparison

| Option | Binary / Runtime Overhead | DSP Expressiveness | Determinism & Control | Vite / Astro Compatibility | Verdict |
| --- | --- | --- | --- | --- | --- |
| **Custom Rust `no_std` → `wasm32-unknown-unknown`** | ~20–45 KB gzipped `.wasm`, zero JS runtime deps | Full (PolyBLEP SuperSaw, ZDF Moog/Juno ladder, 4/6-op FM, wavetables, custom voice stealing) | 100% deterministic, zero GC pauses on audio thread | Excellent — explicit app-supplied URL or base64-inlined worklet | **Recommended for 2.0 WASM core** |
| **Faust (`@grame/faustwasm`)** | Heavy compiler/glue (~150–400 KB+ runtime) | Excellent for filter/FX prototyping & physical modeling | Good, but generated voice-allocation & JS glue are opaque | Awkward (dynamic compilation or multi-file assets) | Great for offline R&D / prototyping filters; too heavy as core runtime |
| **Cmajor (`cmaj`)** | Proprietary runtime/toolchain; ~100–300 KB glue | Very strong DSP DSL & MIDI 2.0 support | Strong, though compiler lives outside JS/TS monorepo | Moderate (extra build tool & loader step) | Strong contender for standalone plugins, extra friction for lightweight web games |
| **Elementary Audio (`@elemaudio/web-renderer`)** | ~60–120 KB runtime; functional graph reconciliation | Very clean JS/TS declarative DSP graph | Good, though graph diffing still runs on main thread + worklet bridge | Good | Best if you want pure JS-authored DSP graphs; less suited to tight 16×7 PolyBLEP voice loops |
| **Offline-Baked Multisample (`OfflineAudioContext` + `<Sampler>`)** | **0 KB new code**; RAM only (~2–6 MB per stereo 4-note/octave bank) | Unlimited synthesis complexity (can bake 64-osc stacks or real samples!) | 100% deterministic; zero audio-thread CPU spike during playback | **100% native** (uses existing `createSampler`) | **Best near-term win** for cinematic pads, brass, and huge unison stacks |

---

## 3. Synth Core Profiles & Capability Matrix

| Engine Profile ID | Runtime Mechanism | Typical Polyphony | Unison / Oscs per Voice | Web Audio Nodes | Latency / Startup | Best Musical Use |
| --- | --- | ---: | ---: | ---: | --- | --- |
| `web-audio-graph` | Tone.js oscillators + `createEnsemble` (3-tap BBD) | 4–5 | 1–3 (`+ ensemble`) | ~30–60 total/rig | Instant (`0 ms`) | Default live rigs, mono basses, plucks, simple leads |
| `multisample-baked` | Pre-rendered stereo `AudioBuffer` bank via `<Sampler>` | 8–16 | **Unlimited** (baked offline) | 1 `BufferSource`/voice | ~50–250 ms one-time bake | Huge unison pads, orchestral swells, "1M-oscillator" brass |
| `wasm-va-supersaw` | 1 `AudioWorkletNode` (Rust PolyBLEP + ZDF ladder) | 8–16 | 7–16 (free detune/stereo) | **1 node total** | Worklet load (~10–30 ms) | Lush supersaws, trance/synthwave stacks, acid leads (<2% CPU) |
| `wasm-fm-dx` | 1 `AudioWorkletNode` (4-op / 6-op FM matrix) | 8–16 | 4–6 operators/voice | **1 node total** | Worklet load (~10–30 ms) | Crystal bells, electric pianos, snappy 80s slap/FM bass |
| `wasm-wavetable` | 1 `AudioWorkletNode` (mip-mapped wavetable + morph) | 8–12 | 2–4 tables + sub | **1 node total** | Worklet load (~10–30 ms) | Evolving digital textures, glassy ambient leads |

---

## 4. Separating Patch Intent from Engine Delivery (`SynthEngine`)

A `Patch` / `SynthProfile` should declare **what the musician wants**, never assume how many Web Audio nodes exist:

```ts
export interface SynthPatchIntent {
  /** Requested polyphony before engine budgeting. */
  readonly voices?: number
  /** Requested unison oscillator count (e.g. `7` for supersaw, or `64` for baked wall). */
  readonly copies?: number
  /** Preferred spatial/chorus ensemble treatment. */
  readonly ensemble?: 'juno' | 'solina'
  /** Synthesis family preference so engines can match or fall back cleanly. */
  readonly synthesis?: 'va' | 'fm' | 'wavetable' | 'sample'
}

export interface SynthEngineCapabilities {
  readonly id:
    | 'web-audio-graph'
    | 'multisample-baked'
    | 'wasm-va-supersaw'
    | 'wasm-fm-dx'
    | 'wasm-wavetable'
  readonly budget: SoundEngineBudget
  readonly supportsAudioWorklet: boolean
  readonly supportsDynamicDetune: boolean
  readonly maxVoices: number
}

export interface SynthEngine {
  readonly capabilities: SynthEngineCapabilities
  createInstrument(profile: SynthProfile): Instrument
}
```

### How an extreme patch ("1M-oscillator trumpet") degrades gracefully

1. **`wasm-va-supersaw`**: clamps `copies` to e.g. `16` PolyBLEP saws per voice with golden-ratio detune + stereo spread, running 8 voices in a single `AudioWorkletNode`.
2. **`multisample-baked`**: renders a dense unison stack offline once per minor third (C2, Eb2, Gb2, A2, ...), then plays back up to 16 voices at near-zero CPU.
3. **`web-audio-graph`**: `resolveVoiceBudget()` clamps `voices`/`copies` to `DEFAULT_WEB_AUDIO_BUDGET` and automatically enables `'juno'` / `'solina'` 3-tap BBD ensemble to preserve lush stereo width inside a strict O(1) node budget.

Voice-stealing policy is owned strictly by each engine (`oldest-released` → `quietest-active` → `oldest-active`) with a short click-free fade-out (`3–5 ms`).

---

## 5. Bundler-Safe AudioWorklet Loading (Vite / Astro / Rollup)

`tone-studio` ships **no hidden worker/worklet paths**. To keep tree-shaking and bundlers rock-solid:

| Strategy | Pros | Cons | Recommendation |
| --- | --- | --- | --- |
| **Explicit app-supplied URL** (`new URL('./synth.worklet.ts', import.meta.url)`) | Works in Vite, Astro, Rollup, webpack; clean CSP; proper HTTP caching & streaming WASM compile | App writes a 3-line wrapper file | **Primary / default API** (mirrors worker convention) |
| **Inline Blob URL + base64 WASM** | Zero extra files for quick demos / Storybook | Bloats JS bundle (+33% base64), blocked by strict CSP (`worker-src`/`script-src 'unsafe-inline'`) | Optional helper package only (`@heygrady/tone-rack-wasm/inline`) |
| **Package-internal relative path** | Looks convenient in Node | **Breaks** across Vite/Astro/Rollup/SSR builds | **Forbidden** |

### Recommended `createWasmSynthEngine` API

```ts
// In the app (Vite / Astro finds and bundles the worklet statically):
const workletUrl = new URL('./tone-synth.worklet.ts', import.meta.url)
const engine = await createWasmSynthEngine({ workletUrl, wasmUrl })

// Passed cleanly to Soundtrack / RigConsole; falls back to web-audio-graph if unsupported:
<Soundtrack rig={nightdriveRig} pack={nightdrivePack} engine={engine} />
```

---

## 6. Phased Rollout Plan

1. **Phase A (Complete / in flight):** `createEnsemble` (`'juno'` / `'solina'`) + `SoundEngineBudget` / `resolveVoiceBudget` inside `packages/tone-rack` (default `web-audio-graph` engine).
2. **Phase B (Low-risk, high payoff):** `bakeProfileToSampler(profile, options)` using `OfflineAudioContext` + existing `createSampler` for `multisample-baked` pads, brass, and huge unison stacks.
3. **Phase C (Dedicated package `@heygrady/tone-rack-wasm`):** Small Rust `no_std` crate compiling to `wasm32-unknown-unknown`, implementing `wasm-va-supersaw` (PolyBLEP + ZDF ladder + stereo unison) with explicit app-supplied `workletUrl` / `wasmUrl` and automatic fallback to `web-audio-graph`.
4. **Phase D:** Add `wasm-fm-dx` (4-op/6-op DX7 bells, EP, slap bass) inside the same Rust crate behind a second mode/program ID.
