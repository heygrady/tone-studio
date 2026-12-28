# Hugging Face Audio Evaluation Models — Reference Notes

When running large-scale automated label mining over hundreds of generated `tone-studio` excerpts, neural audio evaluators can act as fast, inexpensive **pre-filters** before routing borderline or low-scoring takes to full multi-turn LLM review.

## 1. `facebook/audiobox-aesthetics`

Meta's unified reference-free audio aesthetics predictor (works across speech, sound effects, and music). Predicts 4 complementary dimensions on a 1–10 scale:

| Metric | Meaning | Useful Signal in `tone-studio` |
| --- | --- | --- |
| **`PQ`** (Production Quality) | Technical audio fidelity: clarity, noise floor, clipping, mud, distortion. | Fast detector for harshness, clipping, or muddy renders. |
| **`PC`** (Production Complexity) | Density and layering of simultaneous sound elements. | Flags overly sparse intros or overcrowded wall-of-sound peaks. |
| **`CE`** (Content Enjoyment) | Overall musical pleasantness / engagement. | Ranking candidate seeds inside `assembleSong` sweeps. |
| **`CU`** (Content Usefulness) | Suitability for reuse in media/games/production. | Good sanity check for background-friendly game loops. |

**Best use:** Run on `mix.wav` (offline batch step) to triage generated seeds, **always calibrated** against our LLM reviewer calibration gate so systematic biases (e.g., preferring loud mixes over dynamic ones) are corrected.

## 2. `ASLP-lab/SongEval` (MuQ-based)

Open-source song-level aesthetic evaluation model built on the MuQ music representation backbone. Scores full musical excerpts on multiple musical quality axes (coherence, musicality, memorability, clarity).

**Best use:** Complementary check to `audiobox-aesthetics` specifically tuned for **musical structure and coherence** rather than pure signal fidelity — useful when auditing 32–64 bar generated songs for repetitive bass/groove or aimless phrasing.

## 3. `BAAI/MusicEval`

Benchmark and baseline suite for evaluating generative music models with human-aligned prompt/aesthetic scores.

**Best use:** Reference methodology for designing calibration sets, measuring rank correlation (Spearman/Kendall) between fast automated scorers and human/LLM `verdict` labels.

## 4. Multimodal Audio + Spectrogram Embeddings (e.g., Gemma 2 / Qwen Omni)

Combining raw audio encoders (or acoustic feature vectors from `tone-analyst`) with **spectrogram image embeddings** (`score.png`, `spectrum.png`) allows:

- **Duplicate / "same-song" detection:** Cosine similarity over embeddings across generated seeds flags tracks that feel too similar (especially shared basslines or drum grooves).
- **Anomaly clustering:** Groups user `"sounds-bad"` telemetry packets by acoustic signature (`mud_or_masking` vs `dropout_or_silence` vs `ear_fatigue_harshness`) so a single fix resolves an entire cluster.

## Integration Principle

Automated HF scores are **never ground truth** and **must not be injected into `review-packet.md`** prior to an independent Turn 1 verdict (per our non-circularity rule). Store them separately alongside the batch index for triage, clustering, and correlation tracking.
