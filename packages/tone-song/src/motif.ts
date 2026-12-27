import { Rng } from '@heygrady/tone-math'
import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { type AssembleOptions, assembleSong } from './assembleSong.js'
import type { StyleName } from './reinterpretSheet.js'
import type { Library, Pattern, PatternBar, Seed, SongSheet } from './types.js'

/** Length of a base motif, in bars. */
const MOTIF_BARS = 2
const MOTIF_STEPS = MOTIF_BARS * STEPS_PER_BAR

/** A single pitched event inside a reusable motif. */
export interface MotifNote {
  /** Start step within the 2-bar motif (`0..31`). */
  step: number
  /** Duration in 16th-note steps (`1..16`). */
  length: number
  /** Scale or chord degree (`1..9`). */
  digit: number
  /** Relative octave offset (`-1`, `0`, or `1`). */
  octave: number
  /** Accent mark. */
  mark: 'soft' | 'normal' | 'loud'
  /** Slide into the next note (only valid when another note starts right after). */
  slides: boolean
}

/** A reusable, style-aware 2-bar melodic building block. */
export interface Motif {
  readonly bars: 2
  readonly in: 'key' | 'chord'
  readonly notes: readonly MotifNote[]
}

/** Musical development operations for turning one motif into a full 8-bar phrase. */
export type MotifTransform =
  | 'answer'
  | 'invert'
  | 'sequence'
  | 'octaveLift'
  | 'push'

interface PhraseSlot {
  step: number
  length: number
  mark: 'soft' | 'normal' | 'loud'
}

/** Curated synthwave phrasing templates with rests, long holds, and syncopated pickups. */
const PHRASE_TEMPLATES: readonly (readonly PhraseSlot[])[] = [
  // Ask on beat 1 -> answer beat 3 -> sing across bar 2 beat 1 -> breathe.
  [
    { step: 0, length: 4, mark: 'loud' },
    { step: 6, length: 2, mark: 'soft' },
    { step: 8, length: 4, mark: 'loud' },
    { step: 14, length: 2, mark: 'normal' },
    { step: 16, length: 8, mark: 'loud' },
    { step: 24, length: 4, mark: 'normal' },
  ],
  // Syncopated pickup -> soaring hold -> gentle echo -> rest.
  [
    { step: 2, length: 2, mark: 'soft' },
    { step: 4, length: 4, mark: 'loud' },
    { step: 8, length: 8, mark: 'loud' },
    { step: 18, length: 2, mark: 'soft' },
    { step: 20, length: 4, mark: 'normal' },
    { step: 24, length: 4, mark: 'soft' },
  ],
  // Wide atmospheric call with spacious silences.
  [
    { step: 0, length: 8, mark: 'loud' },
    { step: 10, length: 2, mark: 'soft' },
    { step: 12, length: 4, mark: 'normal' },
    { step: 16, length: 4, mark: 'normal' },
    { step: 22, length: 6, mark: 'soft' },
  ],
  // Driving anthem motif pushing into bar 2 with a 4+ anticipation pickup.
  [
    { step: 0, length: 3, mark: 'loud' },
    { step: 3, length: 5, mark: 'loud' },
    { step: 8, length: 4, mark: 'normal' },
    { step: 14, length: 2, mark: 'normal' },
    { step: 16, length: 4, mark: 'loud' },
    { step: 20, length: 4, mark: 'normal' },
    { step: 24, length: 4, mark: 'soft' },
  ],
]

/** Tendency-tone suspension preparing each stable answer resolution downward by step. */
const SUSPENSION_FOR: Partial<Record<number, number>> = {
  3: 4, // 4 -> 3
  8: 9, // 9 -> 8
  1: 2, // 2 -> 1
  5: 6, // 6 -> 5
}

/** Unstable "question" ending degrees for call-and-response phrasing. */
const QUESTION_DEGREES = [2, 4, 6, 7, 5] as const
/** Stable "answer" ending degrees for resolving cadences. */
const ANSWER_DEGREES = [1, 3, 5, 8] as const

const START_DEGREES: Record<StyleName, readonly number[]> = {
  nightdrive: [5, 3, 1, 8],
  grid: [1, 5, 8],
  outrun: [3, 5, 1, 8],
  ambient: [5, 8, 3],
  dreamwave: [5, 3, 6],
  darksynth: [8, 5, 1],
  starlight: [1, 3, 5, 8],
}

const TRANSITIONS: Readonly<Record<number, readonly number[]>> = {
  1: [3, 5, 5, 8, 2, 7],
  2: [1, 3, 5, 3],
  3: [5, 5, 1, 4, 2, 6],
  4: [3, 5, 2, 1],
  5: [8, 8, 6, 3, 3, 4],
  6: [5, 8, 5, 3],
  7: [8, 5, 6, 1],
  8: [5, 6, 9, 5, 3],
  9: [8, 8, 6, 5],
}

function clampDegree(
  digit: number,
  octave: number
): { digit: number; octave: number } {
  let d = digit
  let o = octave
  while (d > 9) {
    d -= 7
    o += 1
  }
  while (d < 1) {
    d += 7
    o -= 1
  }
  return { digit: d, octave: Math.max(-1, Math.min(1, o)) }
}

function sanitizeSlides(notes: readonly MotifNote[]): MotifNote[] {
  const sorted = [...notes].toSorted((a, b) => a.step - b.step)
  return sorted.map((note, index) => {
    const next = sorted[index + 1]
    const touchesNext =
      next !== undefined && note.step + note.length === next.step
    const validLength =
      next !== undefined
        ? Math.min(note.length, Math.max(1, next.step - note.step))
        : note.length
    const maxEnd = MOTIF_STEPS - note.step
    const length = Math.max(1, Math.min(validLength, maxEnd))
    return {
      ...note,
      length,
      slides:
        note.slides &&
        touchesNext &&
        next.step === note.step + length &&
        length >= 2,
    }
  })
}

function pickFrom<T>(rng: Rng, items: readonly T[]): T {
  const index = Math.floor(rng.next() * items.length)
  return items[index] ?? (items[0] as T)
}

function nearestStable(digit: number): number {
  let best = 1
  let bestDist = Infinity
  for (const target of ANSWER_DEGREES) {
    const dist = Math.abs(target - digit)
    if (dist < bestDist) {
      best = target
      bestDist = dist
    }
  }
  return best
}

/**
 * Generate a deterministic 2-bar melodic motif shaped by synthwave phrasing:
 * real rests, singing holds, accented downbeats, legato slides, and an open
 * "question" cadence ready for call-and-response development.
 */
export function generateMotif(
  seed: Seed,
  style: StyleName = 'nightdrive'
): Motif {
  const rng = new Rng(`motif/${style}/${String(seed)}`)
  const fallbackTemplate = PHRASE_TEMPLATES[0]
  if (!fallbackTemplate) {
    throw new Error('No phrase templates available')
  }
  const template =
    style === 'ambient' || style === 'dreamwave'
      ? (PHRASE_TEMPLATES[2] ?? fallbackTemplate)
      : pickFrom(rng, PHRASE_TEMPLATES)

  const starts = START_DEGREES[style]
  let current = pickFrom(rng, starts)
  let lastJump = 0
  const raw: MotifNote[] = []

  for (const [index, slot] of template.entries()) {
    const isLast = index === template.length - 1
    if (index > 0) {
      const nextPool = TRANSITIONS[current] ?? [1, 3, 5]
      // Gap-fill principle: reverse stepwise after a large leap.
      if (Math.abs(lastJump) >= 4) {
        current =
          lastJump > 0 ? Math.max(1, current - 1) : Math.min(9, current + 1)
      } else {
        current = pickFrom(rng, nextPool)
      }
      if (
        isLast &&
        !QUESTION_DEGREES.includes(current as (typeof QUESTION_DEGREES)[number])
      ) {
        current = pickFrom(rng, QUESTION_DEGREES)
      }
    }
    const prev = raw.at(-1)
    lastJump = prev ? current - prev.digit : 0
    const octave =
      style === 'ambient' && current >= 8
        ? 0
        : current >= 9 && rng.next() < 0.35
          ? 1
          : 0
    const nextSlot = template[index + 1]
    const touchesNext =
      nextSlot !== undefined && slot.step + slot.length === nextSlot.step
    const isBarlinePush = slot.step === 14 && nextSlot?.step === 16
    const wantsSlide =
      touchesNext &&
      (isBarlinePush
        ? rng.next() < 0.75
        : slot.length >= 3 && rng.next() < 0.45)
    raw.push({
      step: slot.step,
      length: slot.length,
      digit: current,
      octave,
      mark: slot.mark,
      slides: wantsSlide,
    })
  }

  // Barline anticipation ("the push"): shift a bar-2 beat-1 anchor back to step 14
  // when step 14 is open, pulling momentum across the barline for non-ambient styles.
  if (
    style !== 'ambient' &&
    !raw.some((note) => note.step >= 12 && note.step <= 15) &&
    rng.next() < 0.55
  ) {
    const downbeat = raw.find((note) => note.step === 16)
    if (downbeat && downbeat.length >= 4) {
      downbeat.step = 14
      downbeat.length += 2
    }
  }

  return {
    bars: MOTIF_BARS,
    in: 'key',
    notes: sanitizeSlides(raw),
  }
}

/**
 * Transform a 2-bar motif into a related musical phrase (`answer`, `invert`,
 * `sequence`, `octaveLift`, or `push`).
 *
 * `'answer'` resolves the cadence to a stable degree (`1`, `3`, `5`, `8`) and
 * prepares it with a downward tendency-tone suspension (`4 → 3`, `9 → 8`, `2 → 1`,
 * or `6 → 5`) on the preceding note for natural harmonic gravity.
 */
export function transformMotif(motif: Motif, transform: MotifTransform): Motif {
  const axis = motif.notes[0]?.digit ?? 5
  const mapped: MotifNote[] = motif.notes.map((note, index) => {
    const isLast = index === motif.notes.length - 1
    switch (transform) {
      case 'answer': {
        if (isLast) {
          return {
            ...note,
            digit: nearestStable(note.digit),
            octave: 0,
            mark: 'normal',
            slides: false,
            length: Math.max(4, Math.min(note.length, MOTIF_STEPS - note.step)),
          }
        }
        return { ...note }
      }
      case 'invert': {
        const flipped = clampDegree(axis * 2 - note.digit, note.octave)
        return { ...note, digit: flipped.digit, octave: flipped.octave }
      }
      case 'sequence': {
        const shifted = clampDegree(note.digit + 2, note.octave)
        return { ...note, digit: shifted.digit, octave: shifted.octave }
      }
      case 'octaveLift': {
        const lifted =
          note.mark === 'loud' && note.digit <= 6
            ? Math.min(1, note.octave + 1)
            : note.octave
        return { ...note, octave: lifted }
      }
      case 'push': {
        if (note.step > 0 && note.step % 4 === 0 && note.length >= 2) {
          return { ...note, step: note.step - 1, length: note.length + 1 }
        }
        return { ...note }
      }
      default:
        return { ...note }
    }
  })

  // Apply tendency-tone suspension preparing the stable cadence on `answer`.
  const sorted = mapped.toSorted((a, b) => a.step - b.step)
  if (transform === 'answer' && sorted.length >= 2) {
    const prev = sorted.at(-2)
    const last = sorted.at(-1)
    const tension = last ? SUSPENSION_FOR[last.digit] : undefined
    if (prev && last && tension !== undefined) {
      prev.digit = tension
      prev.octave = 0
      prev.slides = false
    }
  }

  // Prevent overlaps created by `push` by trimming the preceding note cleanly.
  for (let i = 0; i < sorted.length - 1; i++) {
    const cur = sorted[i]
    const next = sorted[i + 1]
    if (!cur || !next) continue
    if (cur.step + cur.length > next.step) {
      cur.length = Math.max(1, next.step - cur.step)
    }
  }
  return {
    ...motif,
    notes: sanitizeSlides(sorted),
  }
}

function encodeBars(motifs: readonly Motif[]): PatternBar[] {
  const bars: PatternBar[] = []
  for (const motif of motifs) {
    const grid = Array.from({ length: MOTIF_STEPS }, () => '.')
    const octGrid = Array.from({ length: MOTIF_STEPS }, () => '.')
    const loudGrid = Array.from({ length: MOTIF_STEPS }, () => '.')

    for (const note of motif.notes) {
      if (note.step < 0 || note.step >= MOTIF_STEPS) continue
      grid[note.step] = String(note.digit)
      if (note.octave > 0) octGrid[note.step] = '^'
      else if (note.octave < 0) octGrid[note.step] = 'v'
      if (note.mark === 'loud') loudGrid[note.step] = 'X'
      else if (note.mark === 'soft') loudGrid[note.step] = 'o'

      const end = Math.min(MOTIF_STEPS, note.step + note.length)
      for (let s = note.step + 1; s < end; s++) {
        grid[s] = note.slides && s === end - 1 ? '~' : '-'
      }
    }

    for (let bar = 0; bar < MOTIF_BARS; bar++) {
      const from = bar * STEPS_PER_BAR
      const to = from + STEPS_PER_BAR
      const notes = grid.slice(from, to).join('')
      const octave = octGrid.slice(from, to).join('')
      const loud = loudGrid.slice(from, to).join('')
      const row: PatternBar = { notes }
      if (octave.includes('^') || octave.includes('v')) row.octave = octave
      if (loud.includes('X') || loud.includes('o')) row.loud = loud
      bars.push(row)
    }
  }
  return bars
}

function sanitizePatternName(name: string): string {
  const clean = name
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
  return clean || 'motif-lead'
}

/**
 * Synthesize a complete **8-bar A/B singing lead `Pattern`** from a seed and style.
 *
 * Structure:
 * - Bars 1–2: Motif A (statement / question)
 * - Bars 3–4: `answer` (resolving call-and-response)
 * - Bars 5–6: `sequence` / `octaveLift` / `push` (B-section development)
 * - Bars 7–8: `invert` + `answer` (cadential resolution with breathing room)
 */
export function synthesizeLeadPattern(
  seed: Seed,
  style: StyleName = 'nightdrive',
  name = `motif-${String(seed)}`
): Pattern {
  const rng = new Rng(`synth-lead/${style}/${String(seed)}`)
  const motifA = generateMotif(seed, style)
  const replyA = transformMotif(motifA, 'answer')
  const devTransform: MotifTransform =
    style === 'darksynth' || style === 'grid'
      ? 'push'
      : rng.next() < 0.5
        ? 'sequence'
        : 'octaveLift'
  const devB = transformMotif(motifA, devTransform)
  const cadenceB = transformMotif(transformMotif(motifA, 'invert'), 'answer')

  return {
    kind: 'pattern',
    name: sanitizePatternName(name),
    part: 'lead',
    in: 'key',
    note: `Synthesized 8-bar A/B ${style} lead motif.`,
    bars: encodeBars([motifA, replyA, devB, cadenceB]),
  }
}

/**
 * Assemble a 64-bar `SongSheet` paired with two freshly synthesized, unique 8-bar
 * A/B lead motifs registered into a cloned `Library` (leaving the input `library`
 * untouched).
 */
export function assembleSongWithMotifs(
  library: Library,
  options: AssembleOptions | undefined,
  seed: Seed
): { sheet: SongSheet; library: Library } {
  const style: StyleName = options?.style ?? 'nightdrive'
  const rawA = synthesizeLeadPattern(
    `${String(seed)}-a`,
    style,
    `motif-a-${String(seed)}`
  )
  const rawB = synthesizeLeadPattern(
    `${String(seed)}-b`,
    style,
    `motif-b-${String(seed)}`
  )
  const provisional = assembleSong(library, options, seed)
  const fitPhrase = (pattern: Pattern): Pattern =>
    pattern.bars.length > provisional.phrase
      ? { ...pattern, bars: pattern.bars.slice(0, provisional.phrase) }
      : pattern
  const motifA = fitPhrase(rawA)
  const motifB = fitPhrase(rawB)
  const extended: Library = {
    patterns: {
      ...library.patterns,
      [motifA.name]: motifA,
      [motifB.name]: motifB,
    },
    progressions: { ...library.progressions },
  }
  const sheet = assembleSong(
    extended,
    {
      ...options,
      preferredPatterns: [
        motifA.name,
        motifB.name,
        ...(options?.preferredPatterns ?? []),
      ],
    },
    seed
  )
  let singleCount = 0
  const withMotifs: SongSheet = {
    ...sheet,
    sections: sheet.sections.map((section) => {
      const lead = section.layers.lead
      if (!lead) return section
      if (lead.patterns.length >= 2) {
        return {
          ...section,
          layers: {
            ...section.layers,
            lead: { patterns: [motifA.name, motifB.name] },
          },
        }
      }
      const chosen = singleCount % 2 === 0 ? motifA.name : motifB.name
      singleCount += 1
      return {
        ...section,
        layers: {
          ...section.layers,
          lead: { patterns: [chosen] },
        },
      }
    }),
  }
  return { sheet: withMotifs, library: extended }
}
