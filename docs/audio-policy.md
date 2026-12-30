# Studio Audio Policy & Live-Path Audition Gate

> Authoritative engineering contract for perceived loudness, audible spectrum, unity-gain processing, live-vs-offline parity, and mandatory ear-check verification across all synthwave, disco, and space-prog rigs.

---

## 1. Nominal Operating Level (`-18 dBFS RMS = 0 dBVU`)

- **Perceived loudness only:** All synths, drum voices, and procedural FX calibrate to perceived loudness (**RMS / K-weighted**), **never** single-sample peak. `makeDrum` (`@heygrady/tone-rack/drums`) enforces 25ms active-window RMS normalization (`DRUM_REFERENCE_RMS_DBFS = -6.0 dBFS` + `drum.level`) for every kit automatically, and `tone-analyst` (`drumsOffline.ts`) calls `makeDrum` directly so offline calibration and live playback never diverge.
- **Measure through the real chain:** Voice loudness and spectrum are verified **through the studio Master Tape Warmth LPF (`14.5 kHz`)**, not raw unfiltered PCM buffers.
- **Single velocity law:** Every instrument normalizes MIDI velocity strictly by `/ 127` via `velocityToGain(loudness, curve)` in `@heygrady/tone-core`:
  - `melodic`: exponent `1.0`
  - `percussive`: exponent `1.6`
  - `fx`: exponent `1.4`
- **Soft-clip safety:** Procedural noise/cymbal/FX buffers use `normalizeBufferToRms` with a `C¹`-smooth `tanh` knee ceiling (`-1 dBFS` default) so high crest factors never cause silent cymbals or harsh clipping.

---

## 2. Per-Voice Audible Spectrum & Loudness Policy

### A. Drum Kits (Measured Live via `Tone.js createDrumMachine` + `14.5 kHz` LPF)

| Voice | Target Band / Decay | Spectral Centroid | Balance / Parity Rule |
| --- | --- | --- | --- |
| `kick` | Fundamental `42–65 Hz` | `60–250 Hz` | Reference anchor (`rms80ms ≈ -4` to `-6 dBFS`). |
| `snare` | Body `170–240 Hz`, crack `1.5–6.5 kHz` | `1.8–5.5 kHz` | Crisp backbeat; no hollow midrange dip. |
| `clap` | Presence `1.0–3.0 kHz` | `1.4–3.2 kHz` | Full stack, never masked under snare. |
| `hat` (closed) | Bandpass `4.2–10.5 kHz`, decay `35–55 ms` | `5.5–8.5 kHz` | **Never** `> 10 kHz` ultrasonic hiss, **never** `< 25 ms` click. |
| `open` hat | Bandpass `3.8–10.5 kHz`, decay `150–260 ms` | `5.5–8.5 kHz` | Crisp sizzle that clears before the next beat. |
| `crash` | Full splash `1.8–9.5 kHz` + shimmer | `4.0–6.8 kHz` | Must read as a **full splash**, not a faint high chime. |
| `ride` | Bell + stick ping `2.4–9.5 kHz` | `4.5–7.2 kHz` | Clear rhythmic shimmer in full-band grooves. |
| `tomhi` / `tommid` / `tomlo` | Body `80–220 Hz` + attack `1–4 kHz` | Pitch-tiered | `-1` to `-4 dB` under snare; **equal L/C/R pan loudness**. |
| `shaker` / `tamb` | Rhythmic top `3.5–10 kHz` | `5.0–7.8 kHz` | Audible groove lift without piercing `> 10 kHz`. |

### B. Synths (`bass`, `chords`, `arp`, `lead`) & Procedural `effects`

- **Synths:** Every preset targets **`-18 ± 2.0 dBFS`** perceptual RMS at velocity `100` on **both** WASM and Web Audio, with max **`±2.0 dB`** cross-engine drift. Zero silent or chirping notes across declared `profile.range`.
- **Effects:** Every voice (`boom`, `impact`, `riser`, `swell`, `downlifter`) across every profile (`riser-fx`, `disco-sweep`, `prog-wash`) is normalized via `normalizeBufferToRms`, staying within **`≤ 1.0 dB` spread** inside its profile.

---

## 3. Unity-Gain Hardware & Panning Policy (`@heygrady/tone-mixer`)

- **Strict `±2.0 dB` unity contract:** Every stompbox pedal and console bus processor (`AutoWah`, `Overdrive` TS/Muff, `Phaser`, `Chorus`, `Rotary`, `Tremolo`, `TapeDelay`, `ParallelCrush`, `ParallelGrit`, flat `ConsoleEq`) must measure within **`±2.0 dB` of unity** against a `-18 dBFS` nominal stereo input (locked in `unityGainContract.test.tsx`).
- **No dry attenuation in parallel processors:** `ParallelCrush` and `ParallelGrit` keep full-band dry at unity (`1.0`); wet parallel sends add density/bite on top without carving crossovers or pulling down dry drums.
- **Equal pan loudness law:** Stereo panning must **never** silently drop panned voices (`hat`, `open`, `crash`, `ride`, `shaker`, `tamb`, `tom*`) `-3.0 dB` below center voices (`kick`, `snare`, `clap`). Live Web Audio (`createDrumMachine.ts`) and offline renderers (`drumsOffline.ts`) must apply the **exact same pan gain law**.

---

## 4. Full-Band Mix & Live-Path Parity Policy

- **Two-sided stem guards:** Calibration checks **both** ceiling (drums too loud) and floor (drums buried) across **both Verse and Chorus** sections on every station.
- **Match the live graph:** Offline calibration (`tone-analyst`) must mirror `RigConsole` routing — including `effects`, `rig.layers`, and tempo-synced stereo `delay` returns.
- **Never trust offline JS alone:** Offline approximations (`drumsOffline.ts`) are fast regression guards, **not** proof that live `Tone.js` audio graphs (`createDrumMachine`, `ParallelCrush`, `RigConsole`) sound right.

---

## 5. Mandatory Live-Path WAV Audition Gate

No sound-design, drum, synth, pedal, or mix fix is complete until it passes all three steps:

1. **Voice-by-voice live render:** Render every affected voice through the live `Tone.js` graph (`createDrumMachine` / synth + `ParallelCrush` + `Tape Warmth 14.5 kHz`) at real pattern velocities to `.wav`.
2. **8-bar live track clip:** Render both a **drums-only** and a **full-band** 8-bar clip from a representative station.
3. **Direct ear-check rubric (via `read_file` on `.wav`):**
   - Every voice is unmistakably audible at musical level.
   - `crash` reads as a full splash (never a tiny chime or hiss).
   - Closed `hat` ticks cleanly and clearly inside the full mix.
   - `tomhi` / `tommid` / `tomlo` punch evenly across L/C/R pan positions.
   - Zero clipping, clicks, chirps, ultrasonic fizz, or silence dropouts.
