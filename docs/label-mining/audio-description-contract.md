# Audio Description Contract (v1)

This contract defines the exact files, strict non-circularity rules, and multi-turn schema exchanged between `tone-analyst` (`studio review-packet`) and any human or LLM reviewer.

## 1. Packet Contents

Every review packet directory contains:

| File | Format | Contents |
| --- | --- | --- |
| `mix.wav` | WAV (stereo PCM) | Rendered master mix through `production: 'studio'` (unless `--raw`). |
| `<part>.wav` | WAV (stereo PCM) | Solo rendered stems for every active part/layer. |
| `score.png` | PNG | Visual note/bar score for spotting phrasing, clashes, and gaps. |
| `spectrum.png` | PNG | Frequency spectrum image for spotting mud, harshness, and balance. |
| `review-packet.md` | Markdown | Human- and LLM-readable summary + per-bar timeline table. |
| `review-packet.json` | JSON | Structured raw facts (`metadata`, `measures`, `barTimeline`, `silenceGaps`, `nanCount`, `telemetry`). |
| `answer-schema.json` | JSON Schema | Strict response schema enforcing describe-then-decide + diagnostic fields. |

## 2. Strict Non-Circularity Rule

A review packet **must contain raw acoustic and symbolic facts only**:

- **Allowed:** `rmsDb`, `peakDbTp`, `isSilent`, `hasNan`, `silenceGaps`, `nanCount`, integrated LUFS, crest factor, stereo width, low/mid/high band dB, `section`, `sectionRole`, `chord`, active `patterns`, `tempo`, `key`, `rig`, `style`, `seed`, and (when generated from `--telemetry`) the raw user note/tags separately labeled as an unverified listener report.
- **Forbidden in the packet:** pre-computed `PASS`/`WARN`/`FAIL` verdicts, recommended fixes, target thresholds framed as conclusions, or leaked expected answers. Reviewers must reason from raw evidence to `verdict` independently.

## 3. Per-Bar Timeline Schema (`barTimeline[]`)

Each entry in `review-packet.json` → `barTimeline` represents exactly one bar (`0`-indexed within the rendered excerpt):

```json
{
  "bar": 0,
  "startSec": 0,
  "endSec": 2.4,
  "rmsDb": -16.8,
  "peakDbTp": -2.1,
  "isSilent": false,
  "hasNan": false,
  "section": "intro",
  "sectionRole": "intro",
  "chord": "Am",
  "patterns": {
    "chords": "swell-1",
    "arp": "wave-1"
  }
}
```

Additional top-level anomaly facts:

- `silenceGaps[]`: contiguous runs of bars where `isSilent === true` (`rmsDb < -55`) totaling `>= 1.5s`, with `{ fromBar, toBar, startSec, endSec, durationSec }`.
- `nanCount`: total number of non-finite (`NaN` / `±Infinity`) samples detected across `mix` and stems.

## 4. Multi-Turn Refinement Loop

1. **Turn 1 (Independent Evaluation):** Reviewer inspects the packet and returns JSON conforming to `answer-schema.json`:
   - `description` (raw factual summary before any judgment)
   - `issues[]` (`{ kind, size, where: { bars: [from, to], part }, evidence }`)
   - `verdict` (`ship | tune | reject | unclear`)
   - `sure` (`yes | lean | no`)
   - `diagnostics` (`{ honestFit, tediousFormat, handlerCouldDo, formatImprovements, shadowDomain }`)
2. **Turn 2 (Hypothesis & Patch):** If `verdict` is `tune` or `reject`, propose the smallest deterministic change targeting the highest-severity issue (e.g., high-pass frequency, pattern swap, `breathe` / `interlock` parameter, transition style).
3. **Turn 3 (Re-Render & Verify):** Re-run `studio review-packet` with the same `{ sheet, style, rig, seed, bars }`, verify the targeted measurement improved, and confirm no regressions across other bars or stems.
