import { Rng } from '@heygrady/tone-math'
import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { buildArrangement } from './arrangement.js'
import {
  type AssembleOptions,
  assembleSong,
  resolveLibraryForStyle,
  resolveSongForm,
} from './assembleSong.js'
import { FORMS } from './forms.js'
import { effectiveSectionKey } from './harmony/key.js'
import { layChords } from './harmony/layChords.js'
import type { GenrePack } from './pack.js'
import type { StyleName } from './reinterpretSheet.js'
import {
  type Library,
  type Pattern,
  type PatternBar,
  sectionRoleCategory,
  type Seed,
  type SongSheet,
} from './types.js'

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
  | 'truncate'
  | 'augment'

/** Built-in 8-bar melodic macro-structures replacing a single fixed A/B skeleton. */
export const LEAD_STRUCTURES = [
  'period',
  'sentence',
  'call-rest-soar',
  'a-a-b-cadence',
  'hook-and-answer',
] as const

export type LeadStructure = (typeof LEAD_STRUCTURES)[number]

/** Optional chord-awareness & role shaping for `generateMotif`. */
export interface GenerateMotifOptions {
  /** Return active diatonic chord degrees (`1..9`) at a motif-local step (`0..31`). */
  readonly chordDegreesAtStep?: (step: number) => readonly number[]
  /** Structural register/density role (`'verse'` sparse mid-register, `'chorus'` soaring lift). */
  readonly role?: 'verse' | 'chorus'
}

/** Optional structure, chord-awareness, phrase length, and role shaping for `synthesizeLeadPattern`. */
export interface SynthesizeLeadOptions extends GenerateMotifOptions {
  /** Override the melodic macro-structure. */
  readonly structure?: LeadStructure
  /** Native phrase length in bars (`4` = 2+2 call/cadence, `8` = full 4-block arc). Defaults to `8`. */
  readonly bars?: 4 | 8
}

interface PhraseSlot {
  step: number
  length: number
  mark: 'soft' | 'normal' | 'loud'
}

/** Curated synthwave phrasing templates (A: sparse/conversational, B: soaring/hook) with rests, holds, and syncopation. */
const PHRASE_TEMPLATES: readonly (readonly PhraseSlot[])[] = [
  // 1 (A): Ask on beat 1 -> answer beat 3 -> sing across bar 2 beat 1 -> breathe.
  [
    { step: 0, length: 4, mark: 'loud' },
    { step: 6, length: 2, mark: 'soft' },
    { step: 8, length: 4, mark: 'loud' },
    { step: 14, length: 2, mark: 'normal' },
    { step: 16, length: 8, mark: 'loud' },
    { step: 24, length: 4, mark: 'normal' },
  ],
  // 2 (A): Syncopated pickup -> soaring hold -> gentle echo -> rest.
  [
    { step: 2, length: 2, mark: 'soft' },
    { step: 4, length: 4, mark: 'loud' },
    { step: 8, length: 8, mark: 'loud' },
    { step: 18, length: 2, mark: 'soft' },
    { step: 20, length: 4, mark: 'normal' },
    { step: 24, length: 4, mark: 'soft' },
  ],
  // 3 (A): Wide atmospheric call with spacious silences.
  [
    { step: 0, length: 8, mark: 'loud' },
    { step: 10, length: 2, mark: 'soft' },
    { step: 12, length: 4, mark: 'normal' },
    { step: 16, length: 4, mark: 'normal' },
    { step: 22, length: 6, mark: 'soft' },
  ],
  // 4 (B): Driving anthem motif pushing into bar 2 with a 4+ anticipation pickup.
  [
    { step: 0, length: 3, mark: 'loud' },
    { step: 3, length: 5, mark: 'loud' },
    { step: 8, length: 4, mark: 'normal' },
    { step: 14, length: 2, mark: 'normal' },
    { step: 16, length: 4, mark: 'loud' },
    { step: 20, length: 4, mark: 'normal' },
    { step: 24, length: 4, mark: 'soft' },
  ],
  // 5 (A): Sparse two-note question answered softly on bar 2 offbeat.
  [
    { step: 4, length: 4, mark: 'normal' },
    { step: 10, length: 4, mark: 'soft' },
    { step: 18, length: 6, mark: 'loud' },
    { step: 26, length: 4, mark: 'soft' },
  ],
  // 6 (A): Delayed entrance floating over beat 2 and landing calmly.
  [
    { step: 4, length: 6, mark: 'loud' },
    { step: 12, length: 2, mark: 'soft' },
    { step: 16, length: 4, mark: 'normal' },
    { step: 22, length: 2, mark: 'soft' },
    { step: 24, length: 6, mark: 'normal' },
  ],
  // 7 (A): Conversational call-and-response with mid-bar breath.
  [
    { step: 0, length: 2, mark: 'normal' },
    { step: 2, length: 2, mark: 'normal' },
    { step: 4, length: 4, mark: 'loud' },
    { step: 16, length: 2, mark: 'soft' },
    { step: 18, length: 2, mark: 'normal' },
    { step: 20, length: 8, mark: 'loud' },
  ],
  // 8 (B): Soaring whole-note hook with bright pickup turnaround.
  [
    { step: 0, length: 12, mark: 'loud' },
    { step: 14, length: 2, mark: 'normal' },
    { step: 16, length: 6, mark: 'loud' },
    { step: 22, length: 2, mark: 'normal' },
    { step: 24, length: 4, mark: 'normal' },
    { step: 28, length: 4, mark: 'soft' },
  ],
  // 9 (B): Energetic synthwave eighth-note lift resolving to sustained peak.
  [
    { step: 0, length: 2, mark: 'loud' },
    { step: 2, length: 2, mark: 'normal' },
    { step: 4, length: 2, mark: 'loud' },
    { step: 6, length: 2, mark: 'soft' },
    { step: 8, length: 8, mark: 'loud' },
    { step: 16, length: 4, mark: 'loud' },
    { step: 20, length: 8, mark: 'normal' },
  ],
  // 10 (B): Syncopated 3+3+2 dance hook soaring across the barline.
  [
    { step: 0, length: 3, mark: 'loud' },
    { step: 3, length: 3, mark: 'normal' },
    { step: 6, length: 2, mark: 'loud' },
    { step: 8, length: 6, mark: 'loud' },
    { step: 16, length: 3, mark: 'loud' },
    { step: 19, length: 3, mark: 'normal' },
    { step: 22, length: 6, mark: 'loud' },
  ],
  // 11 (B): Lydian stair-climb with long luminous top note.
  [
    { step: 0, length: 4, mark: 'normal' },
    { step: 4, length: 4, mark: 'normal' },
    { step: 8, length: 4, mark: 'loud' },
    { step: 12, length: 4, mark: 'loud' },
    { step: 16, length: 12, mark: 'loud' },
    { step: 28, length: 2, mark: 'soft' },
  ],
  // 12 (B): Staccato anthem pulse resolving into wide answer hold.
  [
    { step: 0, length: 2, mark: 'loud' },
    { step: 4, length: 2, mark: 'normal' },
    { step: 6, length: 2, mark: 'loud' },
    { step: 8, length: 4, mark: 'loud' },
    { step: 14, length: 2, mark: 'soft' },
    { step: 16, length: 8, mark: 'loud' },
    { step: 26, length: 2, mark: 'normal' },
    { step: 28, length: 4, mark: 'soft' },
  ],
]

/** Dedicated 5-template spacious/dreamy pool for `ambient` and `dreamwave` leads. */
const AMBIENT_PHRASE_TEMPLATES: readonly (readonly PhraseSlot[])[] = [
  // A1: Wide atmospheric call with spacious silences.
  [
    { step: 0, length: 8, mark: 'loud' },
    { step: 10, length: 2, mark: 'soft' },
    { step: 12, length: 4, mark: 'normal' },
    { step: 16, length: 4, mark: 'normal' },
    { step: 22, length: 6, mark: 'soft' },
  ],
  // A2: Floating late entry dissolving into a long bar-2 horizon hold.
  [
    { step: 4, length: 6, mark: 'soft' },
    { step: 12, length: 4, mark: 'normal' },
    { step: 16, length: 10, mark: 'loud' },
    { step: 28, length: 4, mark: 'soft' },
  ],
  // A3: Gentle bell-like echo pairs with full beat breaths.
  [
    { step: 0, length: 4, mark: 'normal' },
    { step: 6, length: 4, mark: 'soft' },
    { step: 14, length: 2, mark: 'soft' },
    { step: 16, length: 8, mark: 'normal' },
    { step: 26, length: 4, mark: 'soft' },
  ],
  // A4: Sparse question leaving the back half of bar 2 open for pads.
  [
    { step: 0, length: 10, mark: 'loud' },
    { step: 12, length: 4, mark: 'soft' },
    { step: 18, length: 6, mark: 'normal' },
  ],
  // A5: Slow anacrusis sigh into tender suspended resolution.
  [
    { step: 2, length: 6, mark: 'soft' },
    { step: 10, length: 6, mark: 'normal' },
    { step: 18, length: 4, mark: 'soft' },
    { step: 24, length: 8, mark: 'loud' },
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
  disco: [5, 1, 3, 8],
  'space-prog': [5, 8, 3, 1],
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

function snapToNearestChordDegree(
  desired: number,
  chordDegrees: readonly number[]
): number {
  let best = chordDegrees[0] ?? desired
  let bestDist = Infinity
  for (const degree of chordDegrees) {
    const normalized =
      degree > 9 ? degree - 7 : degree < 1 ? degree + 7 : degree
    const dist = Math.abs(normalized - desired)
    if (dist < bestDist) {
      best = normalized
      bestDist = dist
    }
  }
  return best
}

/**
 * Generate a deterministic 2-bar melodic motif shaped by synthwave phrasing:
 * real rests, singing holds, accented downbeats, legato slides, optional
 * chord-tone targeting on strong beats, and an open "question" cadence ready
 * for call-and-response development.
 */
export function generateMotif(
  seed: Seed,
  style: StyleName = 'nightdrive',
  options?: GenerateMotifOptions
): Motif {
  const rng = new Rng(`motif/${style}/${String(seed)}`)
  const fallbackTemplate = PHRASE_TEMPLATES[0]
  if (!fallbackTemplate) {
    throw new Error('No phrase templates available')
  }
  const template =
    style === 'ambient' || style === 'dreamwave' || style === 'space-prog'
      ? pickFrom(rng, AMBIENT_PHRASE_TEMPLATES)
      : options?.role === 'verse'
        ? pickFrom(rng, PHRASE_TEMPLATES.slice(0, 7))
        : options?.role === 'chorus'
          ? pickFrom(rng, PHRASE_TEMPLATES.slice(7))
          : pickFrom(rng, PHRASE_TEMPLATES)

  const starts = START_DEGREES[style]
  let current = pickFrom(rng, starts)
  let lastJump = 0
  const raw: MotifNote[] = []
  const chordAt = options?.chordDegreesAtStep

  for (const [index, slot] of template.entries()) {
    const isLast = index === template.length - 1
    const isStrongBeat = slot.step % 8 === 0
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
    // Chord-aware targeting: strong beats (1 & 3) prefer active chord tones.
    if (chordAt && isStrongBeat) {
      const degrees = chordAt(slot.step)
      if (degrees.length > 0 && rng.next() < 0.85) {
        current = snapToNearestChordDegree(current, degrees)
      }
    }
    const prev = raw.at(-1)
    lastJump = prev ? current - prev.digit : 0
    const octave =
      options?.role === 'chorus'
        ? slot.mark === 'loud' || current >= 7
          ? 1
          : 0
        : options?.role === 'verse'
          ? 0
          : style === 'ambient' && current >= 8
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
  if (transform === 'truncate') {
    const kept = motif.notes.filter((note) => note.step < STEPS_PER_BAR)
    const fallback = kept.length > 0 ? kept : motif.notes.slice(0, 2)
    return {
      ...motif,
      notes: sanitizeSlides(fallback.map((note) => ({ ...note }))),
    }
  }
  if (transform === 'augment') {
    const stretched: MotifNote[] = []
    for (const note of motif.notes) {
      const step = note.step * 2
      if (step >= MOTIF_STEPS) break
      stretched.push({
        ...note,
        step,
        length: Math.min(note.length * 2, MOTIF_STEPS - step),
        slides: false,
      })
    }
    return {
      ...motif,
      notes: sanitizeSlides(stretched),
    }
  }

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
        return {
          ...note,
          digit: Math.max(1, Math.min(9, flipped.digit)),
          octave: Math.max(-1, Math.min(1, flipped.octave)),
        }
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
 * Synthesize a complete **8-bar A/B singing lead `Pattern`** from a seed and style
 * using one of 5 melodic macro-structures:
 * - `'period'`: A -> answer -> A' -> invert+answer
 * - `'sentence'`: 2+2+4 (A -> sequence -> truncate -> octaveLift answer)
 * - `'call-rest-soar'`: A -> breathing truncate -> octaveLift -> answer
 * - `'a-a-b-cadence'`: A -> pushed A -> development B -> answer
 * - `'hook-and-answer'`: A -> truncated answer -> lifted A -> full answer
 */
export function synthesizeLeadPattern(
  seed: Seed,
  style: StyleName = 'nightdrive',
  name = `motif-${String(seed)}`,
  options?: SynthesizeLeadOptions
): Pattern {
  const rng = new Rng(`synth-lead/${style}/${String(seed)}`)
  const motifA = generateMotif(seed, style, options)
  const replyA = transformMotif(motifA, 'answer')
  const structure: LeadStructure =
    options?.structure ?? pickFrom(rng, LEAD_STRUCTURES)
  const devTransform: MotifTransform =
    style === 'darksynth' || style === 'grid'
      ? 'push'
      : rng.next() < 0.5
        ? 'sequence'
        : 'octaveLift'
  const devB = transformMotif(motifA, devTransform)
  const cadenceB = transformMotif(transformMotif(motifA, 'invert'), 'answer')

  const targetBars: 4 | 8 = options?.bars === 4 ? 4 : 8
  let blocks: readonly Motif[]
  if (targetBars === 4) {
    // Native 4-bar call + resolving cadence (no post-hoc `.slice()` truncation).
    switch (structure) {
      case 'sentence':
        blocks = [motifA, transformMotif(replyA, 'octaveLift')]
        break
      case 'call-rest-soar':
        blocks = [motifA, replyA]
        break
      case 'a-a-b-cadence':
        blocks = [transformMotif(motifA, 'push'), replyA]
        break
      case 'hook-and-answer':
        blocks = [motifA, replyA]
        break
      case 'period':
      default:
        blocks = [motifA, cadenceB]
        break
    }
  } else {
    switch (structure) {
      case 'sentence':
        blocks = [
          motifA,
          transformMotif(motifA, 'sequence'),
          transformMotif(motifA, 'truncate'),
          transformMotif(replyA, 'octaveLift'),
        ]
        break
      case 'call-rest-soar':
        blocks = [
          motifA,
          transformMotif(motifA, 'truncate'),
          transformMotif(motifA, 'octaveLift'),
          replyA,
        ]
        break
      case 'a-a-b-cadence':
        blocks = [motifA, transformMotif(motifA, 'push'), devB, replyA]
        break
      case 'hook-and-answer':
        blocks = [
          motifA,
          transformMotif(replyA, 'truncate'),
          transformMotif(motifA, 'sequence'),
          replyA,
        ]
        break
      case 'period':
      default:
        blocks = [motifA, replyA, devB, cadenceB]
        break
    }
  }

  return {
    kind: 'pattern',
    name: sanitizePatternName(name),
    part: 'lead',
    in: 'key',
    note: `Synthesized ${targetBars}-bar ${structure} ${style} lead motif.`,
    bars: encodeBars(blocks),
  }
}

function isGenrePack(source: Library | GenrePack): source is GenrePack {
  return 'library' in source && 'sheets' in source
}

function foldArpDegree(digit: number): number {
  switch (digit) {
    case 6:
      return 4
    case 7:
      return 5
    case 8:
      return 1
    case 9:
      return 2
    default:
      return Math.max(1, Math.min(5, digit))
  }
}

/**
 * Derive a sparse, warm mid-register `arp` echo pattern from a primary 2-bar motif.
 * Notes stay in `1..5` with `v` octave marks (`C3–D#5`) and leave generous rests so
 * intro and breakdown sections converse subtly with the main lead hook.
 */
export function deriveArpEcho(
  motif: Motif,
  style: StyleName,
  name: string,
  maxBars = 4
): Pattern {
  const answer = transformMotif(motif, 'answer')
  const barCount = Math.max(1, Math.min(4, maxBars))
  const noteLength = style === 'ambient' || style === 'dreamwave' ? 4 : 2
  const echoLength = Math.max(1, Math.min(2, noteLength))

  const projectHalf = (source: Motif): Motif => {
    const out: MotifNote[] = []
    for (let bar = 0; bar < MOTIF_BARS; bar++) {
      const from = bar * STEPS_PER_BAR
      const to = from + STEPS_PER_BAR
      const inBar = source.notes.filter(
        (note) => note.step >= from && note.step < to
      )
      const selected = inBar.filter((_, idx) => idx % 2 === 0).slice(0, 3)
      for (const note of selected) {
        const shifted =
          note.step + 2 + echoLength <= to ? note.step + 2 : note.step
        const last = out.at(-1)
        if (last && last.step + last.length >= shifted) continue
        out.push({
          step: shifted,
          length:
            shifted % STEPS_PER_BAR === 0
              ? noteLength
              : Math.min(noteLength, to - shifted),
          digit: foldArpDegree(note.digit),
          octave: -1,
          mark: out.length % 2 === 0 ? 'soft' : 'normal',
          slides: false,
        })
      }
    }
    return { bars: MOTIF_BARS, in: 'key', notes: sanitizeSlides(out) }
  }

  const allBars = encodeBars([projectHalf(motif), projectHalf(answer)])
  return {
    kind: 'pattern',
    name: sanitizePatternName(name),
    part: 'arp',
    in: 'key',
    note: `Sparse mid-register arp echo derived from ${style} motif.`,
    bars: allBars.slice(0, barCount),
  }
}

/**
 * Derive a grounded 2-bar `bass` anchor pattern from a primary motif's rhythmic
 * strong beats, locking downbeats onto chord root `1` with subtle fifth (`5`) and
 * pickup motion.
 */
export function deriveBassAnchor(
  motif: Motif,
  name: string,
  maxBars = 2
): Pattern {
  const barCount = Math.max(1, Math.min(2, maxBars))
  const notes: MotifNote[] = []

  for (let bar = 0; bar < MOTIF_BARS; bar++) {
    const from = bar * STEPS_PER_BAR
    const to = from + STEPS_PER_BAR
    const inBar = motif.notes.filter(
      (note) => note.step >= from && note.step < to
    )
    const barNotes: MotifNote[] = [
      {
        step: from,
        length: 4,
        digit: 1,
        octave: 0,
        mark: 'loud',
        slides: false,
      },
    ]

    const midHit =
      inBar.find((n) => n.step >= from + 6 && n.step <= from + 10)?.step ??
      from + 8
    const snappedMid = Math.max(
      from + 6,
      Math.min(from + 10, midHit - (midHit % 2))
    )
    barNotes.push({
      step: snappedMid,
      length: 3,
      digit: bar === 1 ? 5 : 1,
      octave: 0,
      mark: 'normal',
      slides: false,
    })

    const hasLatePush = inBar.some((n) => n.step >= from + 12)
    if (hasLatePush) {
      const pushStep = inBar.some((n) => n.step === from + 14)
        ? from + 14
        : from + 12
      barNotes.push({
        step: Math.min(to - 2, pushStep),
        length: 2,
        digit: bar === 1 ? 8 : 5,
        octave: 0,
        mark: pushStep === from + 14 ? 'soft' : 'normal',
        slides: false,
      })
    }

    notes.push(...barNotes)
  }

  const allBars = encodeBars([{ bars: MOTIF_BARS, in: 'chord', notes }])
  return {
    kind: 'pattern',
    name: sanitizePatternName(name),
    part: 'bass',
    in: 'chord',
    note: 'Grounded bass anchor derived from motif strong beats.',
    bars: allBars.slice(0, barCount),
  }
}

/**
 * Assemble a `SongSheet` paired with freshly synthesized, self-contained
 * phrase-native A/B lead motifs (harmonized per section against each section's
 * real chord progression), a sparse `arp` echo variant, and a grounded `bass`
 * anchor variant. All generated patterns are attached directly onto
 * `sheet.patterns` and also returned in a cloned `library` for backwards
 * compatibility (leaving the input `library` untouched).
 */
export function assembleSongWithMotifs(
  source: Library | GenrePack,
  options: AssembleOptions | undefined,
  seed: Seed
): { sheet: SongSheet; library: Library } {
  const baseLibrary: Library = isGenrePack(source) ? source.library : source
  const pack = options?.pack ?? (isGenrePack(source) ? source : undefined)
  const style: StyleName = options?.style ?? pack?.defaultStyle ?? 'nightdrive'
  const library: Library = resolveLibraryForStyle(baseLibrary, style)
  const seedKey = String(seed)

  const resolvedFormName = resolveSongForm(options, pack, style, seed)
  const formBlueprint =
    options?.targetBars !== undefined
      ? buildArrangement(
          style,
          options.targetBars,
          new Rng(`assemble/${style}/${seedKey}`),
          { form: resolvedFormName }
        )
      : FORMS[resolvedFormName]
  const targetPhrase: 4 | 8 = formBlueprint.phrase === 4 ? 4 : 8

  const baseMotif = generateMotif(`${seedKey}-a`, style, { role: 'verse' })
  const motifA = synthesizeLeadPattern(
    `${seedKey}-a`,
    style,
    `motif-a-${seedKey}`,
    { role: 'verse', bars: targetPhrase }
  )
  const motifB = synthesizeLeadPattern(
    `${seedKey}-b`,
    style,
    `motif-b-${seedKey}`,
    { role: 'chorus', bars: targetPhrase }
  )
  const arpEcho = deriveArpEcho(
    baseMotif,
    style,
    `motif-arp-${seedKey}`,
    targetPhrase
  )
  const bassAnchor = deriveBassAnchor(
    baseMotif,
    `motif-bass-${seedKey}`,
    targetPhrase
  )

  const localPatterns: Record<string, Pattern> = {
    [motifA.name]: motifA,
    [motifB.name]: motifB,
    [arpEcho.name]: arpEcho,
    [bassAnchor.name]: bassAnchor,
  }

  const extended: Library = {
    patterns: {
      ...library.patterns,
      ...localPatterns,
    },
    progressions: { ...library.progressions },
  }
  const sheet = assembleSong(
    extended,
    {
      ...options,
      ...(pack ? { pack } : {}),
      preferredPatterns: [
        motifA.name,
        motifB.name,
        ...(options?.preferredPatterns ?? []),
      ],
    },
    seed
  )

  // Re-synthesize phrase-native motifs locked to each section's real chord
  // progression (and effective modulated key) so strong beats target chord tones.
  const harmonyKeyOf = (
    section: SongSheet['sections'][number] | undefined
  ): string => {
    if (section === undefined) return ''
    const base =
      typeof section.harmony === 'string'
        ? section.harmony
        : JSON.stringify(section.harmony)
    const mod =
      section.keyShift !== undefined || section.modeShift !== undefined
        ? `@${section.keyShift ?? 0}:${section.modeShift ?? ''}`
        : ''
    return `${base}${mod}`
  }

  const buildChordLookup = (
    section: SongSheet['sections'][number] | undefined
  ): ((step: number) => readonly number[]) | undefined => {
    if (section === undefined) return undefined
    const sectionKey = effectiveSectionKey(sheet, section)
    const spans = layChords(section, sectionKey, library, sheet)
    if (spans.length === 0) return undefined
    const scaleOffsets = sectionKey.scale
    return (step: number) => {
      const totalSteps = section.bars * STEPS_PER_BAR
      const wrapped = totalSteps > 0 ? step % totalSteps : step
      const span =
        spans.find((s) => wrapped >= s.from && wrapped < s.to) ?? spans[0]
      if (span === undefined) return [1, 3, 5]
      const degrees = span.chord.intervals
        .map((semi) => {
          const pc =
            (((span.chord.root + semi - sectionKey.root) % 12) + 12) % 12
          const idx = scaleOffsets.indexOf(pc)
          return idx >= 0 ? idx + 1 : 0
        })
        .filter((d) => d > 0)
      return degrees.length > 0 ? degrees : [1, 3, 5]
    }
  }

  const verseSection =
    sheet.sections.find(
      (s) =>
        s.role !== undefined &&
        sectionRoleCategory(s.role) === 'groove' &&
        s.layers.lead !== undefined
    ) ?? sheet.sections.find((s) => s.layers.lead !== undefined)
  const chorusSection =
    sheet.sections.find(
      (s) =>
        s.role !== undefined &&
        sectionRoleCategory(s.role) === 'peak' &&
        s !== verseSection &&
        s.layers.lead !== undefined
    ) ??
    sheet.sections.find(
      (s) =>
        s.role !== undefined &&
        sectionRoleCategory(s.role) === 'peak' &&
        s.layers.lead !== undefined
    ) ??
    sheet.sections.find((s) => s.layers.lead !== undefined)
  const verseHarmonyKey = harmonyKeyOf(verseSection)
  const chorusHarmonyKey = harmonyKeyOf(chorusSection)
  const verseChords = buildChordLookup(verseSection)
  const chorusChords = buildChordLookup(chorusSection)

  const lockedA =
    verseChords !== undefined
      ? synthesizeLeadPattern(`${seedKey}-a`, style, `motif-a-${seedKey}`, {
          role: 'verse',
          bars: targetPhrase,
          chordDegreesAtStep: verseChords,
        })
      : motifA
  const lockedB =
    chorusChords !== undefined
      ? synthesizeLeadPattern(`${seedKey}-b`, style, `motif-b-${seedKey}`, {
          role: 'chorus',
          bars: targetPhrase,
          chordDegreesAtStep: chorusChords,
        })
      : motifB
  localPatterns[lockedA.name] = lockedA
  localPatterns[lockedB.name] = lockedB
  extended.patterns[lockedA.name] = lockedA
  extended.patterns[lockedB.name] = lockedB

  // Cache section-harmonized variants keyed by `(role, harmonyKey)` so sections
  // with distinct chord progressions get harmony-matched leads without bloat.
  const sectionLeadCache = new Map<string, string>([
    [`a:${verseHarmonyKey}`, lockedA.name],
    [`b:${chorusHarmonyKey}`, lockedB.name],
  ])
  const resolveSectionMotif = (
    variant: 'a' | 'b',
    section: SongSheet['sections'][number]
  ): string => {
    const hKey = harmonyKeyOf(section)
    const cacheKey = `${variant}:${hKey}`
    const cached = sectionLeadCache.get(cacheKey)
    if (cached !== undefined) return cached
    const chords = buildChordLookup(section)
    if (chords === undefined) {
      return variant === 'a' ? lockedA.name : lockedB.name
    }
    const pattern = synthesizeLeadPattern(
      `${seedKey}-${variant}`,
      style,
      `motif-${variant}-${seedKey}-${section.name}`,
      {
        role: variant === 'a' ? 'verse' : 'chorus',
        bars: targetPhrase,
        chordDegreesAtStep: chords,
      }
    )
    localPatterns[pattern.name] = pattern
    extended.patterns[pattern.name] = pattern
    sectionLeadCache.set(cacheKey, pattern.name)
    return pattern.name
  }

  const useBassAnchor =
    new Rng(`motif-bass-enable/${style}/${seedKey}`).next() < 0.35
  const sections = sheet.sections.map((section, idx) => {
    const nextLayers = { ...section.layers }
    const lead = nextLayers.lead
    if (lead) {
      const formLead = formBlueprint.sections[idx]?.lead
      if (
        formLead === 'ab' ||
        (formLead === undefined && lead.patterns.length >= 2)
      ) {
        nextLayers.lead = {
          patterns: [
            resolveSectionMotif('a', section),
            resolveSectionMotif('b', section),
          ],
        }
      } else {
        // Respect each section's declarative `lead: 'a' | 'b'` intent from the form blueprint.
        const roleCat =
          section.role !== undefined
            ? sectionRoleCategory(section.role)
            : undefined
        const variant: 'a' | 'b' =
          formLead === 'b'
            ? 'b'
            : formLead === 'a'
              ? 'a'
              : roleCat === 'peak' || roleCat === 'contrast'
                ? 'b'
                : 'a'
        const chosen = resolveSectionMotif(variant, section)
        nextLayers.lead = { patterns: [chosen] }
      }
    }
    const roleCategory =
      section.role !== undefined ? sectionRoleCategory(section.role) : undefined
    const wantsArpEcho =
      section.moment !== 'drum-break' &&
      (roleCategory === 'opening' ||
        roleCategory === 'break' ||
        roleCategory === 'closing')
    if (wantsArpEcho && nextLayers.arp) {
      nextLayers.arp = {
        ...nextLayers.arp,
        patterns: [arpEcho.name],
      }
    }
    const wantsBassAnchor =
      section.moment !== 'bass-solo' &&
      section.moment !== 'drum-break' &&
      (roleCategory === 'groove' || roleCategory === 'tension')
    if (useBassAnchor && wantsBassAnchor && nextLayers.bass) {
      const existing = nextLayers.bass.patterns
      if (!existing.includes(bassAnchor.name)) {
        nextLayers.bass = {
          ...nextLayers.bass,
          patterns: [bassAnchor.name, ...existing],
        }
      }
    }
    return {
      ...section,
      layers: nextLayers,
    }
  })

  const extraPatterns: Record<string, Pattern> = {}
  const extraProgs: Record<string, (typeof library.progressions)[string]> = {}
  const embedAll = style === 'disco' || style === 'space-prog'
  for (const section of sections) {
    if (
      typeof section.harmony === 'string' &&
      (embedAll || !baseLibrary.progressions[section.harmony]) &&
      library.progressions[section.harmony]
    ) {
      const prog = library.progressions[section.harmony]
      if (prog) extraProgs[section.harmony] = prog
    }
    for (const layer of Object.values(section.layers)) {
      for (const pName of layer?.patterns ?? []) {
        if (
          !localPatterns[pName] &&
          (embedAll || !baseLibrary.patterns[pName]) &&
          library.patterns[pName]
        ) {
          const pat = library.patterns[pName]
          if (pat) extraPatterns[pName] = pat
        }
      }
    }
  }
  const hasExtraProgs = Object.keys(extraProgs).length > 0

  const withMotifs: SongSheet = {
    ...sheet,
    patterns: {
      ...sheet.patterns,
      ...extraPatterns,
      ...localPatterns,
    },
    ...(hasExtraProgs
      ? { progressions: { ...sheet.progressions, ...extraProgs } }
      : {}),
    sections,
  }
  return { sheet: withMotifs, library: extended }
}
