# Calibration & QC Bench

The **Calibration & QC Bench** (`packages/tone-analyst/src/calibrate.ts` + `scripts/calibrate.ts`) provides fast, deterministic, offline verification of WASM synth preset levels, stereo phase integrity, spectral balance, and exact track replays for `Sounds Bad` reports.

## Commands

### Full Audit (`yarn calibrate`)

```sh
yarn calibrate
```

1. **WASM Preset Pocket Audit** — Renders every curated WASM preset (8 leads, 8 basses, 7 chords, 7 arps) through its real `nightdrive` Chorus fader (single-note A1 for basses, A4 for leads/arps, 3-note Am for chords). Fails on:
   - `NaN` / non-finite samples
   - Clipping (`peakDb > -0.5 dBFS`)
   - Deviation beyond **`±2.2 dB`** from the part median RMS
2. **Station 8-Bar Chorus Sweep** — Renders an 8-bar Chorus window for all 7 DJ stations and measures `loudness`, `truePeak`, `spectral4`, `subMonoCorr`, and `crestDb`. Fails on:
   - `NaN` / non-finite samples
   - Clipping (`truePeak > -0.5 dBTP`)
   - Sub-bass phase correlation below **`0.85`** (`subMonoCorr < 0.85`)

### Exact Track Replay (`yarn calibrate:replay`)

```sh
yarn calibrate:replay --station deep-space --seed radio-91819 --track 30 --bar 16 --bars 8 --stems
```

Flags:

| Flag        | Default              | Purpose                                     |
| ----------- | -------------------- | ------------------------------------------- |
| `--station` | `synthwave-fm`       | DJ station ID                               |
| `--seed`    | `calibrate-replay`   | Radio session seed                          |
| `--track`   | `0`                  | Zero-based track index in the radio session |
| `--bar`     | `0`                  | Start bar of the rendered window            |
| `--bars`    | `8`                  | Window length in bars                       |
| `--out`     | `.local/calibration` | Output directory for rendered `.wav` files  |
| `--stems`   | off                  | Also write individual bass/chords/arp/lead  |

## Target Ranges

| Metric         | Band / Target               | Notes                                       |
| -------------- | --------------------------- | ------------------------------------------- |
| `truePeak`     | `<= -0.5 dBTP`              | Leaves safety headroom ahead of ceiling     |
| `subMonoCorr`  | `>= 0.85` (`+1.0` ideal)    | Correlation strictly below `120 Hz`         |
| `crestDb`      | `8..18 dB`                  | `truePeak - integrated loudness`            |
| `spectral4`    | `<120`, `120-500`, `500-5k`, `>5k Hz` | dB share relative to total power |
| Preset pocket  | `±2.2 dB` from part median  | Keeps cast rotations balanced automatically |

## Workflow for `Sounds Bad` Packets

1. Copy the deterministic `replayCommand` from a `Sounds Bad` telemetry packet in Studio DJ.
2. Run it in the terminal with `--stems` to render the exact window and per-stem `.wav` files into `.local/calibration/`.
3. Inspect the printed JSON report (`profiles`, `faders`, `pan`, `rmsDb`, `spectral4`, `subMonoCorr`, `crestDb`) and adjust the preset trim, rig fader, or mix curve until `yarn calibrate` passes cleanly.
