# Music Label Mining Policy (v1)

This policy defines the unit of review, issue taxonomy, severity scale, verdict, and confidence fields used when labeling rendered `tone-studio` excerpts for mix, arrangement, and transition quality.

## 1. Unit of Review

One review unit is a **single rendered musical excerpt**:

- **Standard excerpt:** 16–32 consecutive bars from one `SongSheet` rendered through `production: 'studio'` (including `mix.wav`, solo stems, `score.png`, `spectrum.png`, and `review-packet.md` / `review-packet.json`).
- **DJ transition window:** 8–16 bars straddling a dynamic `transitionTo` / `setSheets` switch bar (typically 4–8 bars before the switch and 4–8 bars after).
- **Deterministic replay:** every unit carries `{ sheet, style, rig, seed, bars, production }` so any finding can be reproduced bit-for-bit after a fix.

Reviewers **must** evaluate the audio and raw measurements **as rendered** — never assume an issue is fixed, and never infer intent from sheet names.

## 2. Issue Taxonomy (Non-Overlapping Kinds)

Every detected problem is tagged with exactly one `kind`:

| `kind` | Definition | Primary Evidence |
| --- | --- | --- |
| `dropout_or_silence` | Unexpected silence, dead channel, truncated tail, or audio-thread cutout lasting beyond intentional rests (`>= 1.5s` dead air, `hasNan`, or missing stem). | Per-bar `rmsDb < -55`, `silenceGaps`, `hasNan`, stem waveform. |
| `clipping_or_distortion` | Audible digital clipping, limiter pumping, inter-sample overshoot (`> 0 dBTP`), or harsh unintended saturation. | `peakDbTp`, `pushed`, crest factor, transient spectrogram spikes. |
| `mud_or_masking` | Low-end or low-mid congestion where non-bass parts (`chords`, `arp`, `lead`, `fx`) obscure `kick` or `bass`. | Solo stem `< 200 Hz` energy, `masking` measurements, `bassVsChordsDb`. |
| `ear_fatigue_harshness` | Sibilant, brittle, shrill, or relentless upper-mid/high energy (`2–10 kHz`) or flat wall-of-sound stereo placement that tires the ear. | `high` band energy, `spectrum.png`, sustained loudness without rests. |
| `repetitive_bass_or_groove` | Bassline, drum loop, or chord rhythm feels static, robotic, or identical to nearby tracks across phrases. | `barTimeline[].patterns`, repeated pattern names across bars/phrases. |
| `harmonic_clash` | Audible wrong notes, dissonant lead-over-chord rubs, awkward key change, or unresolved cross-key transition. | `barTimeline[].chord`, `score.png`, `melodyChordClearance`, solo stems. |
| `awkward_transition` | Abrupt level jump, jarring tempo snap, drumless cliff after a peak, premature rig swap, or missing/mismatched riser/impact at a section or song switch. | Transition bar range, bar-to-bar `rmsDb` delta, `transition` metadata. |
| `flat_dynamics` | Little contrast between calm and peak sections; lack of breathing room in `lead` or arrangement. | `dynamicArcDb`, `leadRestRatio`, `rmsDb` variance across bars. |

## 3. Issue Severity (`size`)

| `size` | Meaning |
| --- | --- |
| `minor` | Noticeable on close/studio listening, does not break casual playback. |
| `moderate` | Clearly distracting on normal playback; should be tuned before shipping. |
| `severe` | Broken or unlistenable (silence/dropout, NaN, clipping, major clash, jarring jump). |

## 4. Location (`where`)

Every issue must specify:

- `bars`: 0-indexed inclusive-exclusive range `[fromBar, toBar)` inside the rendered excerpt (e.g. `[14, 16)`).
- `part`: affected part (`"mix" | "drums" | "bass" | "chords" | "arp" | "lead" | "effects"` or a `rig.layers` name).

## 5. Separate Verdict & Confidence

Keep **decision** and **certainty** strictly separate:

- **`verdict`** (overall quality decision for the excerpt):
  - `ship`: Ready for production listening; zero `severe` issues and at most minor polish notes.
  - `tune`: Fundamentally musical, but has `minor`/`moderate` mix, arrangement, or transition issues worth fixing.
  - `reject`: Broken or unmusical (`severe` dropout, NaN, clipping, clash, or jarring transition).
  - `unclear`: Insufficient evidence (missing stems, ambiguous artifact, or borderline measurement).
- **`sure`** (reviewer confidence in `verdict`):
  - `yes`: High confidence; acoustic and symbolic evidence clearly agree.
  - `lean`: Moderate confidence; likely correct, worth a second opinion if borderline.
  - `no`: Low confidence; uncertain or conflicting signals.
