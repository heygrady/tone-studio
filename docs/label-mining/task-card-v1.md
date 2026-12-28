# Task Card — Music Review (v1)

- **Card version:** `v1`
- **Policy:** [`policy.md`](./policy.md)
- **Contract:** [`audio-description-contract.md`](./audio-description-contract.md)
- **Compatible reviewers:** Multi-turn LLM reviewers (e.g., Terra Low, Qwen 4) and calibrated human listeners.

## Purpose

Turn a deterministic `tone-studio` review packet into a structured, reproducible, non-circular quality label plus actionable engineering tweaks.

## Inputs Provided

1. `mix.wav` — stereo rendered master mix (44.1 kHz, 16-bit PCM).
2. Solo stems (`drums.wav`, `bass.wav`, `chords.wav`, `arp.wav`, `lead.wav`, `effects.wav`, plus any active `rig.layers` stems).
3. `score.png` — visual piano-roll / bar timeline.
4. `spectrum.png` — frequency spectrum visualization.
5. `review-packet.md` — concise Markdown summary with raw per-bar acoustic & symbolic facts.
6. `review-packet.json` — machine-readable packet (`barTimeline[]`, `silenceGaps[]`, `nanCount`, `measures`, `metadata`).
7. `answer-schema.json` — strict JSON Schema for the reply.

## Required Turn Structure

### Turn 1: Describe, Then Decide + Diagnostics

1. **Describe first** (facts only — cite bar numbers, dB/dBTP values, chords, and active pattern names from the packet).
2. **List concrete issues** using only the 8 non-overlapping kinds from `policy.md`, each with `kind`, `size`, `where` (`bars` + `part`), and `evidence`.
3. **Decide `verdict`** (`ship | tune | reject | unclear`) **and `sure`** (`yes | lean | no`) separately.
4. **Complete diagnostic fields** to catch contract and tooling friction:
   - `honestFit`: Does the policy cleanly fit what you heard/measured?
   - `tediousFormat`: Which part of the packet was noisy or hard to scan?
   - `handlerCouldDo`: What measurement or check should `tone-analyst` compute automatically?
   - `formatImprovements`: Concrete suggestions for `review-packet.md` / `review-packet.json` / `score.png`.
   - `shadowDomain`: Underlying music/DSP concept not yet modeled in our schema.

### Turn 2+: Targeted Fix & Re-Verify

When `verdict` is `tune` or `reject`:
1. Propose the **smallest concrete change** (rig knob/insert, pattern change, `breathe`/`interlock`/`effects` adjustment, or transition style change).
2. Re-render the exact same `{ sheet, style, rig, seed, bars }` window into a new review packet.
3. Compare before/after raw measurements and confirm the issue cleared without introducing a new issue.

## Calibration Gate

Before a reviewer model or prompt revision is trusted for batch label mining:

1. Run a **calibration set** containing known clean excerpts, known clipping/masking cases, known dropouts/NaN cases, and known awkward transitions.
2. Require **`>= 90%` verdict agreement** against the reference set across **2 consecutive fresh rounds** (fresh context, no leaked answers).
3. Require Turn 1 diagnostic fields to cite **real packet facts** (no hallucinated bar numbers, dB values, or pattern names).

## Optional Pre-Filter

For large batch sweeps (e.g., 100+ generated seeds), optionally run [`facebook/audiobox-aesthetics`](./hf-models-research.md) (`PQ`, `PC`, `CE`, `CU`) first to route the lowest-scoring and borderline excerpts to full multi-turn LLM review while sampling top-scoring excerpts to guard against blind spots.
