import {
  clampMidiNote,
  DRUM_VOICES,
  midiToNoteName,
  type Part,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import type { MixSpotlight } from '@heygrady/tone-session'
import {
  backbeatDelayForStyle,
  chordStrumForStyle,
  grooveForStyle,
} from '@heygrady/tone-session/soundtrack'
import {
  type BarInspection,
  type ChordBars,
  type DjTransitionStyle,
  type Mood,
  type Pattern,
  type PatternBar,
  type PitchedPart,
  RANGES,
  type Section,
  type SongSheet,
} from '@heygrady/tone-song'
import { outrunPack } from '@heygrady/tone-song/packs'
import type { DjSnapshot } from './djAdapter.js'

export type GenerationDirectiveTone = 'mint' | 'pink' | 'amber' | 'violet'

export interface GenerationDirective {
  readonly label: string
  readonly title: string
  readonly tone: GenerationDirectiveTone
}

export interface PatternStepCell {
  readonly step: number
  readonly token: string
  readonly kind: 'rest' | 'hit' | 'sustain' | 'slide'
  readonly loud: 'accent' | 'normal' | 'soft'
  readonly octave: -1 | 0 | 1
  /** Resolved concrete note name (e.g. `F2`) for pitched melodic steps. */
  readonly resolvedNote?: string | undefined
  /** Resolved MIDI note number after range folding + layer transpose. */
  readonly resolvedMidi?: number | undefined
  /** True when the section's density mood currently thins out this pattern step. */
  readonly thinned: boolean
  /** Minimum section density (`0..1`) required for this step to survive thinning. */
  readonly densityNeed: number
}

export interface PatternRowView {
  readonly id: string
  readonly label: string
  readonly steps: readonly PatternStepCell[]
}

export interface ProgressionBarView {
  readonly index: number
  readonly label: string
  readonly active: boolean
}

export interface DegreePitchEntry {
  readonly degree: string
  readonly note: string
  readonly midi: number
}

export interface RiggingStage {
  readonly stage: string
  readonly value: string
  readonly title: string
  readonly tone?: GenerationDirectiveTone | undefined
}

export interface HarmonicGuide {
  readonly keyLabel: string
  readonly rootPc: number
  readonly scale: readonly number[]
  readonly scalePcs: ReadonlySet<number>
  readonly chordLabel?: string | undefined
  readonly chordRootPc?: number | undefined
  readonly chordIntervals: readonly number[]
  readonly chordPcs: ReadonlySet<number>
  readonly chordToneNames: readonly string[]
}

export interface PartGenerationState {
  readonly role: Part
  readonly status: 'active' | 'waiting' | 'done' | 'silent'
  readonly statusLabel: string
  readonly sectionName: string
  readonly sectionRole: string
  readonly barInSection: number
  readonly sectionBars: number
  readonly phraseBars: number
  readonly barInPhrase: number
  readonly windowLabel: string
  readonly patternName?: string | undefined
  readonly patternSource?: 'motif' | 'library' | undefined
  readonly patternMode?: 'chord' | 'key' | undefined
  readonly patternNote?: string | undefined
  readonly patternBarIndex: number
  readonly patternBarCount: number
  readonly patternPool: readonly string[]
  readonly passNumber: number
  readonly isRepeatPass: boolean
  readonly turnChancePct: number
  readonly notesKept: number
  readonly notesTotal: number
  readonly densityIgnored: boolean
  readonly degreeMap: readonly DegreePitchEntry[]
  readonly riggingSteps: readonly RiggingStage[]
  readonly fillName?: string | undefined
  readonly fillLands?: string | undefined
  readonly fillActiveNow: boolean
  readonly preDropRollActive: boolean
  readonly stepRows: readonly PatternRowView[]
  readonly progression?: readonly ProgressionBarView[] | undefined
  readonly chordLabel?: string | undefined
  readonly chordEnrichment?: '+7th' | '+9th' | undefined
  readonly composerMoods: {
    readonly energy: number
    readonly density: number
    readonly tension: number
    readonly variation: number
  }
  readonly targetVelocity: {
    readonly soft: number
    readonly normal: number
    readonly loud: number
  }
  readonly composerRange?:
    | {
        readonly low: number
        readonly high: number
        readonly label: string
      }
    | undefined
  readonly transpose: number
  readonly harmonicGuide: HarmonicGuide
  readonly directives: readonly GenerationDirective[]
}

const MODE_SCALES: Readonly<Record<string, readonly number[]>> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
}

const NOTE_TO_PC: Readonly<Record<string, number>> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
}

const PC_TO_NAME = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

const FIRST_ROOT = { bass: 28, arp: 57, lead: 62 } as const
const BETWEEN_INTERVALS: Partial<Record<number, readonly [number, number]>> = {
  2: [2, 1],
  4: [5, 6],
  6: [9, 8],
}

const IN_BEAT_RANK = [0, 2, 3, 1] as const
const BEAT_RANK = [3, 1, 2, 0] as const

const DRUM_SHORT_LABELS: Readonly<Record<string, string>> = {
  kick: 'KCK',
  snare: 'SNR',
  clap: 'CLP',
  rim: 'RIM',
  hat: 'HAT',
  open: 'OPN',
  tomhi: 'TMH',
  tommid: 'TMM',
  tomlo: 'TML',
  crash: 'CRS',
  ride: 'RDE',
  shaker: 'SHK',
  tamb: 'TMB',
  cowbell: 'CWB',
}

const PRE_DROP_ROLL_STEPS = new Set([0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15])

function isPatternHit(ch: string): boolean {
  return ch !== '.' && ch !== ' ' && ch !== '-' && ch !== '~' && ch.length === 1
}

function lookupPattern(
  sheet: SongSheet,
  name: string | undefined
):
  | { readonly pattern: Pattern; readonly source: 'motif' | 'library' }
  | undefined {
  if (name === undefined) return undefined
  if (sheet.patterns !== undefined && Object.hasOwn(sheet.patterns, name)) {
    const own = sheet.patterns[name]
    if (own !== undefined) return { pattern: own, source: 'motif' }
  }
  const libPatterns = outrunPack.library.patterns
  if (Object.hasOwn(libPatterns, name)) {
    const lib = libPatterns[name]
    if (lib !== undefined) return { pattern: lib, source: 'library' }
  }
  return undefined
}

function lookupHarmony(
  sheet: SongSheet,
  section: Section
): ChordBars | undefined {
  if (typeof section.harmony !== 'string') return section.harmony
  if (
    sheet.progressions !== undefined &&
    Object.hasOwn(sheet.progressions, section.harmony)
  ) {
    return sheet.progressions[section.harmony]?.harmony
  }
  const libProgs = outrunPack.library.progressions
  if (Object.hasOwn(libProgs, section.harmony)) {
    return libProgs[section.harmony]?.harmony
  }
  return undefined
}

function evaluateSectionMood(
  section: Section,
  mood: Mood,
  bar: number
): number {
  const entry = section.moods[mood]
  if (typeof entry === 'number') return entry
  const span = Math.max(1, section.bars)
  const frac = Math.min(1, Math.max(0, bar / span))
  return entry.from + (entry.to - entry.from) * frac
}

function parseHarmonicGuide(
  keyLabel: string,
  chordLabel: string | undefined
): HarmonicGuide {
  const [rawRoot = 'A', rawMode = 'minor'] = keyLabel.trim().split(/\s+/)
  const rootPc = NOTE_TO_PC[rawRoot] ?? 9
  const scale = MODE_SCALES[rawMode.toLowerCase()] ?? MODE_SCALES.minor ?? []
  const scalePcs = new Set(scale.map((semi) => (rootPc + semi) % 12))

  let chordRootPc: number | undefined
  const chordIntervals: number[] = []
  const chordPcs = new Set<number>()
  const chordToneNames: string[] = []
  if (chordLabel !== undefined) {
    const match = /^([A-G][#b]?)(.*)$/.exec(chordLabel.trim())
    const rootName = match?.[1]
    const suffix = (match?.[2] ?? '').trim()
    if (rootName !== undefined && Object.hasOwn(NOTE_TO_PC, rootName)) {
      chordRootPc = NOTE_TO_PC[rootName]
      if (chordRootPc !== undefined) {
        const lower = suffix.toLowerCase()
        chordIntervals.push(0)
        if (lower.startsWith('sus2')) chordIntervals.push(2, 7)
        else if (lower.startsWith('sus4')) chordIntervals.push(5, 7)
        else if (lower.startsWith('dim')) chordIntervals.push(3, 6)
        else if (lower.startsWith('aug')) chordIntervals.push(4, 8)
        else if (lower.startsWith('5')) chordIntervals.push(7)
        else if (lower.startsWith('m') && !lower.startsWith('maj')) {
          chordIntervals.push(3, 7)
        } else {
          chordIntervals.push(4, 7)
        }
        if (lower.includes('maj7') || lower.includes('maj9')) {
          chordIntervals.push(11)
        } else if (lower.includes('dim7')) {
          chordIntervals.push(9)
        } else if (lower.includes('7') || lower.includes('9')) {
          chordIntervals.push(10)
        }
        if (lower.includes('6')) chordIntervals.push(9)
        if (lower.includes('9')) chordIntervals.push(2)
        for (const semi of chordIntervals) {
          const pc = (chordRootPc + semi) % 12
          if (!chordPcs.has(pc)) {
            chordPcs.add(pc)
            chordToneNames.push(PC_TO_NAME[pc] ?? 'C')
          }
        }
      }
    }
  }

  return {
    keyLabel,
    rootPc,
    scale,
    scalePcs,
    ...(chordLabel !== undefined && { chordLabel }),
    ...(chordRootPc !== undefined && { chordRootPc }),
    chordIntervals,
    chordPcs,
    chordToneNames,
  }
}

/** Exact mirror of `tone-song`'s `chordStep`, `keyStep`, `intoRange`, and `findPitch`. */
function chordStepInterval(digit: number, guide: HarmonicGuide): number {
  if (digit > 7) return 12 + chordStepInterval(digit - 7, guide)
  const intervals =
    guide.chordIntervals.length > 0 ? guide.chordIntervals : [0, 3, 7]
  const chordRoot = guide.chordRootPc ?? guide.rootPc
  const has = (...wanted: number[]) =>
    wanted.find((interval) => intervals.includes(interval))
  switch (digit) {
    case 1:
      return 0
    case 3:
      return has(4, 3, 5, 2) ?? chordStepInterval(5, guide)
    case 5:
      return has(7, 6, 8) ?? 7
    case 7:
      return (intervals.length > 3 ? has(10, 11, 9) : undefined) ?? 12
    default: {
      const [first, second] = BETWEEN_INTERVALS[digit] ?? [0, 0]
      const inScale = (interval: number) =>
        guide.scale.includes((chordRoot + interval - guide.rootPc + 24) % 12)
      return inScale(first) || !inScale(second) ? first : second
    }
  }
}

function keyStepInterval(digit: number, guide: HarmonicGuide): number {
  if (digit > 7) return 12 + keyStepInterval(digit - 7, guide)
  return guide.scale[digit - 1] ?? 0
}

function resolvePitchForDigit(
  digit: number,
  octave: -1 | 0 | 1,
  part: 'bass' | 'arp' | 'lead',
  mode: 'chord' | 'key',
  guide: HarmonicGuide,
  transpose: number
): number {
  const root =
    mode === 'key' ? guide.rootPc : (guide.chordRootPc ?? guide.rootPc)
  const interval =
    mode === 'key'
      ? keyStepInterval(digit, guide)
      : chordStepInterval(digit, guide)
  const from = FIRST_ROOT[part]
  const base = from + ((root - from + 120) % 12) + interval + octave * 12
  const { low, high } = RANGES[part]
  let moved = base
  while (moved > high) moved -= 12
  while (moved < low) moved += 12
  return Math.max(0, Math.min(127, moved + transpose))
}

/**
 * Exact mirror of `tone-song`'s `rankNotes`: assigns every non-strong-beat,
 * non-loud hit across the full pattern a deterministic density threshold `0..1`.
 */
function computeDensityThresholds(
  pattern: Pattern,
  labels: readonly string[]
): ReadonlyMap<string, number> {
  const optional: Array<{
    readonly id: string
    readonly rank: number
    readonly row: number
    readonly step: number
  }> = []
  for (let rowIdx = 0; rowIdx < labels.length; rowIdx++) {
    const label = labels[rowIdx]
    if (label === undefined) continue
    const isMelodic = label === 'notes'
    for (let barIdx = 0; barIdx < pattern.bars.length; barIdx++) {
      const bar = pattern.bars[barIdx]
      if (bar === undefined) continue
      const clean = (bar[label] ?? '').replace(/\s+/g, '')
      const cleanLoud = isMelodic ? (bar.loud ?? '').replace(/\s+/g, '') : clean
      for (let s = 0; s < STEPS_PER_BAR; s++) {
        const ch = clean[s] ?? '.'
        if (!isPatternHit(ch)) continue
        const absStep = barIdx * STEPS_PER_BAR + s
        const loudCh = cleanLoud[s] ?? '.'
        if (absStep % 4 === 0 || loudCh === 'X') continue
        const kind = loudCh === 'o' ? 2 : absStep % 2 === 0 ? 0 : 1
        const beat = Math.floor((absStep % 16) / 4)
        const rank =
          kind * 100 +
          IN_BEAT_RANK.indexOf((absStep % 4) as 0 | 1 | 2 | 3) * 10 +
          BEAT_RANK.indexOf(beat as 0 | 1 | 2 | 3)
        optional.push({
          id: `${label}/${absStep}`,
          rank,
          row: rowIdx,
          step: absStep,
        })
      }
    }
  }
  optional.sort((a, b) => a.rank - b.rank || a.row - b.row || a.step - b.step)
  const map = new Map<string, number>()
  for (let i = 0; i < optional.length; i++) {
    const item = optional[i]
    if (item !== undefined) {
      map.set(item.id, (i + 0.5) / optional.length)
    }
  }
  return map
}

interface ParseRowContext {
  readonly label: string
  readonly barIndex: number
  readonly density: number
  readonly ignoreDensity: boolean
  readonly thresholds: ReadonlyMap<string, number>
  readonly pitchResolver?:
    | ((digit: number, octave: -1 | 0 | 1) => number)
    | undefined
}

function parseStepRow(
  rawRow: string,
  ctx: ParseRowContext,
  loudRow?: string,
  octaveRow?: string,
  isMelodic = false
): readonly PatternStepCell[] {
  const clean = rawRow.replace(/\s+/g, '')
  const cleanLoud = loudRow?.replace(/\s+/g, '') ?? ''
  const cleanOct = octaveRow?.replace(/\s+/g, '') ?? ''
  const cells: PatternStepCell[] = []
  let prevThinned = false
  for (let step = 0; step < STEPS_PER_BAR; step++) {
    const ch = clean[step] ?? '.'
    const loudMark = isMelodic ? (cleanLoud[step] ?? '.') : ch
    const octMark = isMelodic ? (cleanOct[step] ?? '.') : '.'
    const loud: PatternStepCell['loud'] =
      loudMark === 'X' ? 'accent' : loudMark === 'o' ? 'soft' : 'normal'
    const octave: PatternStepCell['octave'] =
      octMark === '^' ? 1 : octMark === 'v' ? -1 : 0
    if (ch === '.' || ch === ' ') {
      prevThinned = false
      cells.push({
        step,
        token: '·',
        kind: 'rest',
        loud: 'normal',
        octave: 0,
        thinned: false,
        densityNeed: 0,
      })
    } else if (ch === '-') {
      cells.push({
        step,
        token: '—',
        kind: 'sustain',
        loud: 'normal',
        octave: 0,
        thinned: prevThinned,
        densityNeed: 0,
      })
    } else if (ch === '~') {
      cells.push({
        step,
        token: '~',
        kind: 'slide',
        loud: 'normal',
        octave: 0,
        thinned: prevThinned,
        densityNeed: 0,
      })
    } else {
      const absStep = ctx.barIndex * STEPS_PER_BAR + step
      const densityNeed = ctx.thresholds.get(`${ctx.label}/${absStep}`) ?? 0
      const thinned = !ctx.ignoreDensity && ctx.density < densityNeed
      prevThinned = thinned
      const digit = isMelodic ? Number(ch) : 0
      const resolvedMidi =
        isMelodic &&
        Number.isFinite(digit) &&
        digit >= 1 &&
        ctx.pitchResolver !== undefined
          ? ctx.pitchResolver(digit, octave)
          : undefined
      const resolvedNote =
        resolvedMidi !== undefined
          ? midiToNoteName(clampMidiNote(resolvedMidi))
          : undefined
      const token = isMelodic
        ? `${ch}${octave > 0 ? '↑' : octave < 0 ? '↓' : ''}`
        : ch === 'X'
          ? '●'
          : ch === 'o'
            ? '◦'
            : '•'
      cells.push({
        step,
        token,
        kind: 'hit',
        loud,
        octave,
        ...(resolvedNote !== undefined && { resolvedNote }),
        ...(resolvedMidi !== undefined && { resolvedMidi }),
        thinned,
        densityNeed,
      })
    }
  }
  return cells
}

function buildDrumRows(
  bar: PatternBar,
  barIndex: number,
  density: number,
  thresholds: ReadonlyMap<string, number>,
  ignoreDensity: boolean
): readonly PatternRowView[] {
  const rows: PatternRowView[] = []
  for (const voice of DRUM_VOICES) {
    const raw = bar[voice]
    if (raw === undefined) continue
    const steps = parseStepRow(raw, {
      label: voice,
      barIndex,
      density,
      ignoreDensity,
      thresholds,
    })
    if (steps.every((s) => s.kind === 'rest')) continue
    rows.push({
      id: voice,
      label: DRUM_SHORT_LABELS[voice] ?? voice.slice(0, 3).toUpperCase(),
      steps,
    })
  }
  return rows.slice(0, 5)
}

function buildPreDropRollRows(): readonly PatternRowView[] {
  const snare: PatternStepCell[] = []
  const tom: PatternStepCell[] = []
  for (let step = 0; step < STEPS_PER_BAR; step++) {
    const active = PRE_DROP_ROLL_STEPS.has(step)
    if (!active) {
      snare.push({
        step,
        token: '·',
        kind: 'rest',
        loud: 'normal',
        octave: 0,
        thinned: false,
        densityNeed: 0,
      })
      tom.push({
        step,
        token: '·',
        kind: 'rest',
        loud: 'normal',
        octave: 0,
        thinned: false,
        densityNeed: 0,
      })
      continue
    }
    if (step >= 12) {
      snare.push({
        step,
        token: '·',
        kind: 'rest',
        loud: 'normal',
        octave: 0,
        thinned: false,
        densityNeed: 0,
      })
      tom.push({
        step,
        token: step >= 14 ? '●' : '•',
        kind: 'hit',
        loud: step >= 14 ? 'accent' : 'normal',
        octave: 0,
        thinned: false,
        densityNeed: 0,
      })
    } else {
      snare.push({
        step,
        token: step >= 8 ? '●' : '•',
        kind: 'hit',
        loud: step >= 8 ? 'accent' : 'normal',
        octave: 0,
        thinned: false,
        densityNeed: 0,
      })
      tom.push({
        step,
        token: '·',
        kind: 'rest',
        loud: 'normal',
        octave: 0,
        thinned: false,
        densityNeed: 0,
      })
    }
  }
  return [
    { id: 'snare', label: 'SNR', steps: snare },
    { id: 'tom', label: 'TOM', steps: tom },
  ]
}

function resolveSection(
  sheet: SongSheet,
  plan: BarInspection | undefined,
  barInTrack: number
): { readonly section: Section; readonly barInSection: number } {
  if (plan !== undefined) {
    const byName = sheet.sections.find((s) => s.name === plan.section)
    if (byName !== undefined) {
      return {
        section: byName,
        barInSection: Math.max(0, Math.min(byName.bars - 1, plan.barInSection)),
      }
    }
  }
  let cursor = 0
  for (const section of sheet.sections) {
    if (barInTrack >= cursor && barInTrack < cursor + section.bars) {
      return { section, barInSection: barInTrack - cursor }
    }
    cursor += section.bars
  }
  const fallback = sheet.sections[0]
  if (fallback !== undefined) return { section: fallback, barInSection: 0 }
  return {
    section: {
      name: 'main',
      bars: 8,
      harmony: [['i']],
      layers: {},
      moods: {
        energy: 0.6,
        density: 0.6,
        tension: 0.3,
        brightness: 0.55,
        space: 0.6,
        variation: 0.3,
      },
    },
    barInSection: 0,
  }
}

function isPitchedPart(part: Part): part is PitchedPart {
  return (
    part === 'bass' || part === 'chords' || part === 'arp' || part === 'lead'
  )
}

function isTunePart(part: Part): part is 'bass' | 'arp' | 'lead' {
  return part === 'bass' || part === 'arp' || part === 'lead'
}

function calcVelocity(base: number, energy: number): number {
  return Math.min(127, Math.max(1, Math.round(base + (energy - 0.5) * 40)))
}

function transitionDirectiveForPart(
  role: Part,
  style: DjTransitionStyle,
  barsToNext: number
): GenerationDirective | undefined {
  const countdown = `${barsToNext}b`
  switch (style) {
    case 'riser-drop':
      if (role === 'drums') {
        return {
          label: `HPF SWEEP (${countdown})`,
          title:
            'Riser-drop transition sweeping drum high-pass filter before drop',
          tone: 'amber',
        }
      }
      if (role === 'bass') {
        return {
          label: `SUB HPF PULL (${countdown})`,
          title: 'Riser-drop pulls sub-bass HPF in final bars for drop impact',
          tone: 'amber',
        }
      }
      return {
        label: `RISER LIFT (${countdown})`,
        title: 'Riser-drop transition opening tone and delay throw into Deck B',
        tone: 'amber',
      }
    case 'bass-swap':
      if (role === 'bass') {
        return {
          label: `BASS SWAP -10dB (${countdown})`,
          title: 'Bass-swap transition ducks Deck A bass before Deck B enters',
          tone: 'amber',
        }
      }
      if (role === 'drums') {
        return {
          label: `SWAP -3dB (${countdown})`,
          title: 'Bass-swap eases drums across the handoff boundary',
          tone: 'amber',
        }
      }
      return undefined
    case 'filter-wash':
      if (role === 'chords' || role === 'arp') {
        return {
          label: `LPF WASH (${countdown})`,
          title: 'Filter-wash closes tone and blooms reverb/delay into Deck B',
          tone: 'amber',
        }
      }
      return role === 'bass'
        ? undefined
        : {
            label: `VERB WASH (${countdown})`,
            title: 'Filter-wash pushes hall reverb & delay throws',
            tone: 'amber',
          }
    case 'ambient-bridge':
      if (role === 'drums') {
        return {
          label: `DRUMS FADE (${countdown})`,
          title: 'Ambient-bridge fades drums down -8 dB across transition',
          tone: 'amber',
        }
      }
      return role === 'bass'
        ? undefined
        : {
            label: `AMBIENT WASH (${countdown})`,
            title: 'Ambient-bridge opens hall reverb wash across transition',
            tone: 'amber',
          }
  }
}

export function resolvePartGeneration(input: {
  readonly role: Part
  readonly transpose?: number | undefined
  readonly snapshot: DjSnapshot
  readonly plan?: BarInspection | undefined
  readonly spotlight?: MixSpotlight | undefined
}): PartGenerationState {
  const { role, snapshot, plan, spotlight } = input
  const transpose = input.transpose ?? 0
  const sheet = snapshot.current.sheet
  const { section, barInSection } = resolveSection(
    sheet,
    plan,
    snapshot.barInTrack
  )
  const sectionBars = plan?.sectionBars ?? section.bars
  const sectionRole = plan?.sectionRole ?? section.role ?? section.name
  const phraseBars = Math.max(1, sheet.phrase)
  const barInPhrase = barInSection % phraseBars

  const layer = role === 'effects' ? undefined : section.layers[role]
  const heardFrom = layer?.bars?.from ?? 0
  const heardTo = layer?.bars?.to ?? sectionBars
  const windowLabel =
    layer?.bars !== undefined
      ? `bars ${heardFrom + 1}–${heardTo}`
      : `all ${sectionBars}b`

  let status: PartGenerationState['status'] = 'silent'
  let statusLabel = 'Silent in section'
  if (layer !== undefined) {
    if (barInSection < heardFrom) {
      status = 'waiting'
      statusLabel = `Enters bar ${heardFrom + 1}`
    } else if (barInSection >= heardTo) {
      status = 'done'
      statusLabel = `Ended bar ${heardTo}`
    } else {
      status = 'active'
      statusLabel = 'Playing'
    }
  }

  const patternPool = layer?.patterns ?? []
  const rawPatternName =
    role === 'effects'
      ? undefined
      : (plan?.patterns[role] ??
        (status === 'active'
          ? (snapshot.current.activePatterns[role] ?? patternPool[0])
          : undefined))

  const patternName = status === 'active' ? rawPatternName : undefined
  const found = lookupPattern(sheet, patternName)
  const pattern = found?.pattern
  const patternBarCount = pattern?.bars.length ?? 0
  const patternBarIndex =
    patternBarCount > 0 ? barInPhrase % patternBarCount : 0
  const passNumber =
    patternBarCount > 0 ? Math.floor(barInPhrase / patternBarCount) + 1 : 1
  const isRepeatPass = passNumber > 1

  const composerMoods = {
    energy: evaluateSectionMood(section, 'energy', barInSection),
    density: evaluateSectionMood(section, 'density', barInSection),
    tension: evaluateSectionMood(section, 'tension', barInSection),
    variation: evaluateSectionMood(section, 'variation', barInSection),
  }

  const targetVelocity = {
    soft: calcVelocity(50, composerMoods.energy),
    normal: calcVelocity(90, composerMoods.energy),
    loud: calcVelocity(120, composerMoods.energy),
  }

  const turnChancePct = Math.round(
    composerMoods.variation * (2 - composerMoods.variation) * 100
  )

  const effectiveKeyLabel = plan?.key ?? snapshot.current.key
  const harmonicGuide = parseHarmonicGuide(effectiveKeyLabel, plan?.chord)
  const patternMode = pattern?.in ?? (isTunePart(role) ? 'chord' : undefined)

  const fillName = role === 'drums' ? plan?.patterns.fill : undefined
  const fillFound = lookupPattern(sheet, fillName)
  const fillPattern = fillFound?.pattern
  const fillBarSpan = fillPattern?.bars.length ?? 0
  const fillActiveNow =
    role === 'drums' &&
    fillPattern !== undefined &&
    barInPhrase >= phraseBars - fillBarSpan
  const preDropRollActive =
    role === 'drums' &&
    sectionRole === 'build' &&
    barInSection === sectionBars - 1 &&
    !fillActiveNow

  const densityIgnored = role === 'lead' || fillActiveNow || preDropRollActive

  let stepRows: readonly PatternRowView[] = []
  if (role === 'drums') {
    if (preDropRollActive) {
      stepRows = buildPreDropRollRows()
    } else if (fillActiveNow && fillPattern !== undefined) {
      const fillIdx = Math.max(
        0,
        Math.min(
          fillPattern.bars.length - 1,
          barInPhrase - (phraseBars - fillBarSpan)
        )
      )
      const fillBar = fillPattern.bars[fillIdx]
      if (fillBar !== undefined) {
        stepRows = buildDrumRows(
          fillBar,
          fillIdx,
          composerMoods.density,
          new Map(),
          true
        )
      }
    } else if (pattern !== undefined) {
      const activeBar = pattern.bars[patternBarIndex]
      if (activeBar !== undefined) {
        const thresholds = computeDensityThresholds(pattern, DRUM_VOICES)
        stepRows = buildDrumRows(
          activeBar,
          patternBarIndex,
          composerMoods.density,
          thresholds,
          false
        )
      }
    }
  } else if (role === 'chords' && pattern !== undefined) {
    const activeBar = pattern.bars[patternBarIndex]
    if (activeBar?.chord !== undefined) {
      const thresholds = computeDensityThresholds(pattern, ['chord'])
      stepRows = [
        {
          id: 'chord',
          label: 'CHD',
          steps: parseStepRow(activeBar.chord, {
            label: 'chord',
            barIndex: patternBarIndex,
            density: composerMoods.density,
            ignoreDensity: false,
            thresholds,
          }),
        },
      ]
    }
  } else if (pattern !== undefined && isTunePart(role)) {
    const activeBar = pattern.bars[patternBarIndex]
    if (activeBar?.notes !== undefined) {
      const thresholds = computeDensityThresholds(pattern, ['notes'])
      const mode = patternMode ?? 'chord'
      stepRows = [
        {
          id: 'notes',
          label: mode === 'key' ? 'KEY' : 'DEG',
          steps: parseStepRow(
            activeBar.notes,
            {
              label: 'notes',
              barIndex: patternBarIndex,
              density: composerMoods.density,
              ignoreDensity: role === 'lead',
              thresholds,
              pitchResolver: (digit, octave) =>
                resolvePitchForDigit(
                  digit,
                  octave,
                  role,
                  mode,
                  harmonicGuide,
                  transpose
                ),
            },
            activeBar.loud,
            activeBar.octave,
            true
          ),
        },
      ]
    }
  }

  let notesTotal = 0
  let notesKept = 0
  const seenDegrees = new Map<string, DegreePitchEntry>()
  for (const row of stepRows) {
    for (const cell of row.steps) {
      if (cell.kind !== 'hit') continue
      notesTotal += 1
      if (!cell.thinned) notesKept += 1
      if (
        cell.resolvedNote !== undefined &&
        cell.resolvedMidi !== undefined &&
        !seenDegrees.has(cell.token)
      ) {
        seenDegrees.set(cell.token, {
          degree: cell.token,
          note: cell.resolvedNote,
          midi: cell.resolvedMidi,
        })
      }
    }
  }
  const degreeMap = [...seenDegrees.values()]

  const harmonyBars = lookupHarmony(sheet, section)
  const progression =
    role === 'chords' && harmonyBars !== undefined && harmonyBars.length > 0
      ? harmonyBars.map((barChords, idx) => ({
          index: idx,
          label: barChords.join(' · '),
          active: barInSection % harmonyBars.length === idx,
        }))
      : undefined

  const chordEnrichment: '+7th' | '+9th' | undefined =
    role === 'chords'
      ? composerMoods.tension >= 0.75
        ? '+9th'
        : composerMoods.tension >= 0.5
          ? '+7th'
          : undefined
      : undefined

  const baseRange = isPitchedPart(role) ? RANGES[role] : undefined
  const composerRange =
    baseRange !== undefined
      ? (() => {
          const low = Math.max(0, Math.min(127, baseRange.low + transpose))
          const high = Math.max(0, Math.min(127, baseRange.high + transpose))
          return {
            low,
            high,
            label: `${midiToNoteName(clampMidiNote(low))}–${midiToNoteName(clampMidiNote(high))}`,
          }
        })()
      : undefined

  // Build explicit 4-column "How notes are chosen" rigging telemetry stages.
  const riggingSteps: RiggingStage[] = []
  if (status === 'active') {
    if (role === 'drums') {
      riggingSteps.push({
        stage: 'Source',
        value: preDropRollActive
          ? 'Pre-Drop Roll'
          : fillActiveNow && fillName !== undefined
            ? `Fill ${fillName}`
            : `Pattern ${patternBarIndex + 1}/${Math.max(1, patternBarCount)}`,
        title:
          'Active rhythm source feeding drum MIDI triggers for the current bar',
        tone: fillActiveNow || preDropRollActive ? 'pink' : 'mint',
      })
      riggingSteps.push({
        stage: 'Density Gate',
        value: densityIgnored
          ? `${notesTotal}/${notesTotal} (bypass)`
          : `${notesKept}/${notesTotal} @ ${Math.round(composerMoods.density * 100)}%`,
        title:
          'rankNotes keeps beats & accents first, then admits 8ths, 16ths, and ghost notes as density rises',
        tone: notesKept < notesTotal ? 'amber' : 'mint',
      })
      riggingSteps.push({
        stage: 'Repeat',
        value: isRepeatPass
          ? `Pass ${passNumber} · ${turnChancePct}%`
          : 'Pass 1 (base)',
        title:
          'Pass 1 plays as written; repeat passes roll against variation to turn around the second half',
        tone: isRepeatPass && turnChancePct > 0 ? 'violet' : undefined,
      })
      riggingSteps.push({
        stage: 'Vel (s/n/l)',
        value: `${targetVelocity.soft}/${targetVelocity.normal}/${targetVelocity.loud}`,
        title:
          'Composed MIDI velocity targets (ghost / normal / accent) scaled by section energy',
      })
    } else if (role === 'chords') {
      const tones =
        harmonicGuide.chordToneNames.length > 0
          ? harmonicGuide.chordToneNames.join(' ')
          : harmonicGuide.keyLabel
      riggingSteps.push({
        stage: 'Voicing',
        value: `${plan?.chord ?? harmonicGuide.keyLabel} (${tones})`,
        title:
          'Progression numeral resolved in song key and enriched by section tension (>=50% 7th, >=75% 9th)',
        tone: 'amber',
      })
      riggingSteps.push({
        stage: 'Density Gate',
        value: `${notesKept}/${notesTotal} @ ${Math.round(composerMoods.density * 100)}%`,
        title: 'Chord rhythm strokes surviving section density thinning',
        tone: notesKept < notesTotal ? 'amber' : 'mint',
      })
      riggingSteps.push({
        stage: 'Repeat',
        value: isRepeatPass
          ? `Pass ${passNumber} · ${turnChancePct}%`
          : 'Pass 1 (base)',
        title:
          'First pass plays pattern verbatim; repeat passes roll variation for rhythmic turn-arounds',
        tone: isRepeatPass && turnChancePct > 0 ? 'violet' : undefined,
      })
      riggingSteps.push({
        stage: 'Register',
        value:
          spotlight?.leadActive === true
            ? `${composerRange?.label ?? 'D3–E5'} ↓lead`
            : (composerRange?.label ?? 'D3–E5'),
        title:
          spotlight?.leadActive === true
            ? 'Voice-led in range and folded >=2st below active lead (above G#3)'
            : 'Voice-led smoothly inside composer chord register',
        tone: spotlight?.leadActive === true ? 'violet' : 'mint',
      })
    } else if (isTunePart(role)) {
      const mode = patternMode ?? 'chord'
      riggingSteps.push({
        stage: 'Pitch Map',
        value:
          mode === 'key'
            ? `Key ${harmonicGuide.keyLabel}`
            : `Chord ${plan?.chord ?? harmonicGuide.keyLabel}`,
        title:
          mode === 'key'
            ? 'Pattern digits index the song scale and settle half-step rubs onto chord tones'
            : 'Pattern digits (1,3,5,7,8) index tones of the active chord',
        tone: mode === 'key' ? 'violet' : 'amber',
      })
      riggingSteps.push({
        stage: 'Density Gate',
        value:
          role === 'lead'
            ? `${notesTotal}/${notesTotal} (full)`
            : `${notesKept}/${notesTotal} @ ${Math.round(composerMoods.density * 100)}%`,
        title:
          role === 'lead'
            ? 'Lead bypasses density thinning so melodic contours remain intact'
            : 'rankNotes keeps strong beats & accents, thinning weaker subdivisions below section density',
        tone: role !== 'lead' && notesKept < notesTotal ? 'amber' : 'mint',
      })
      riggingSteps.push({
        stage: 'Repeat',
        value: isRepeatPass
          ? `Pass ${passNumber} · ${turnChancePct}%`
          : 'Pass 1 (base)',
        title:
          'First pass plays pattern verbatim; repeats roll variation for turn-arounds & velocity drift',
        tone: isRepeatPass && turnChancePct > 0 ? 'violet' : undefined,
      })
      riggingSteps.push({
        stage: 'Fold Range',
        value:
          composerRange !== undefined
            ? transpose !== 0
              ? `${composerRange.label} (${transpose > 0 ? `+${transpose}` : transpose}st)`
              : composerRange.label
            : '—',
        title:
          'Out-of-bounds notes are folded by octaves into the composer pitch range',
      })
    }
  } else {
    riggingSteps.push(
      {
        stage: 'Status',
        value: statusLabel,
        title: `Instrument state in section "${section.name}"`,
      },
      {
        stage: 'Section',
        value: `${section.name} (${barInSection + 1}/${sectionBars})`,
        title: `Current song section and bar position`,
      },
      {
        stage: 'Window',
        value: layer !== undefined ? windowLabel : 'Not scheduled',
        title: 'Bars of this section where this part is active',
      },
      {
        stage: role === 'drums' ? 'Vel (s/n/l)' : 'Fold Range',
        value:
          role === 'drums'
            ? `${targetVelocity.soft}/${targetVelocity.normal}/${targetVelocity.loud}`
            : (composerRange?.label ?? '—'),
        title:
          role === 'drums'
            ? 'Composed MIDI velocity targets scaled by section energy'
            : 'Composer pitch range constraint for this instrument',
      }
    )
  }

  const directives: GenerationDirective[] = []
  if (transpose !== 0) {
    directives.push({
      label: `TRANSPOSE ${transpose > 0 ? `+${transpose}` : transpose}st`,
      title: `Layer transposes incoming ${role} MIDI by ${transpose} semitones`,
      tone: 'violet',
    })
  }
  if (found?.source === 'motif') {
    directives.push({
      label: 'SYNTH MOTIF',
      title: 'Sheet-local procedural motif synthesized for this track seed',
      tone: 'pink',
    })
  }
  if (fillActiveNow && fillName !== undefined) {
    directives.push({
      label: fillPattern?.lands
        ? `FILL → ${fillPattern.lands.toUpperCase()}`
        : 'FILL BAR',
      title: `Phrase-ending drum fill "${fillName}" active on bar ${barInPhrase + 1}/${phraseBars}`,
      tone: 'pink',
    })
  }
  if (preDropRollActive) {
    directives.push({
      label: 'PRE-DROP ROLL',
      title: 'Accelerating 8th→16th snare/tom crescendo into next section drop',
      tone: 'pink',
    })
  }
  if (
    section.moment === 'bass-solo' ||
    (role === 'bass' && spotlight?.bassSolo)
  ) {
    if (role === 'bass') {
      directives.push({
        label: 'BASS SOLO',
        title: 'Bass spotlight: +1.5dB boost, tone lift, and 75% parallel grit',
        tone: 'amber',
      })
    }
  }
  if (
    section.moment === 'drum-break' ||
    (role === 'drums' && spotlight?.drumBreak)
  ) {
    if (role === 'drums') {
      directives.push({
        label: 'DRUM BREAK',
        title: 'Drum break spotlight: drier reverb (-3dB) and 45% NY crush',
        tone: 'amber',
      })
    }
  }
  if (section.moment === 'stop-time') {
    directives.push({
      label: 'STOP-TIME',
      title: 'Producer stop-time section moment',
      tone: 'amber',
    })
  }
  if (section.moment === 'final-chorus-lift') {
    directives.push({
      label: 'FINAL LIFT',
      title: 'Final chorus lift with guaranteed crash landing',
      tone: 'pink',
    })
  }
  if (section.harmonicPush && (role === 'chords' || role === 'bass')) {
    directives.push({
      label: 'HARMONIC PUSH',
      title:
        'Anticipates bar-2 and bar-4 chord changes by 2 sixteenths (& of 4)',
      tone: 'violet',
    })
  }
  if (role === 'bass' && status === 'active') {
    directives.push({
      label: 'KICK-LOCK',
      title:
        'Interlock boosts bass velocity (+8) on kick hits and trims overlapping tails',
      tone: 'mint',
    })
  }
  if (
    (role === 'chords' || role === 'arp') &&
    spotlight?.leadActive &&
    status === 'active'
  ) {
    directives.push({
      label: role === 'arp' ? 'HOCKET + POCKET' : 'INTERLOCK POCKET',
      title:
        role === 'arp'
          ? 'Arp drops <=2st lead onset rubs, ducks <=7st proximity, and yields -1.0dB pocket'
          : 'Chords drop voices within 2st of lead (above G#3) and yield -1.5dB pocket',
      tone: 'violet',
    })
  }
  if (role === 'chords' && status === 'active') {
    const strumMs = chordStrumForStyle(snapshot.current.style)
    if (strumMs > 0) {
      directives.push({
        label: `STRUM ${strumMs}ms`,
        title: `Ascending micro-strum roll (${strumMs}ms) for ${snapshot.current.style}`,
        tone: 'mint',
      })
    }
  }
  if (role === 'drums' && status === 'active') {
    const backbeatMs = backbeatDelayForStyle(
      snapshot.current.style,
      snapshot.current.tempo
    )
    if (backbeatMs > 0) {
      directives.push({
        label: `BACKBEAT +${Math.round(backbeatMs)}ms`,
        title: `Laid-back snare/clap pocket delay for ${snapshot.current.style}`,
        tone: 'mint',
      })
    }
    const groove = grooveForStyle(snapshot.current.style)
    if (groove.swing !== undefined && groove.swing > 0) {
      directives.push({
        label: `SWING ${Math.round(groove.swing * 100)}%`,
        title: `Style swing applied to 16th groove (${snapshot.current.style})`,
        tone: 'mint',
      })
    }
  }
  if (role === 'arp' && status === 'active') {
    directives.push({
      label: '8-BAR SWEEP',
      title: 'MixEngineer sweeps arp filter tone open across each 8-bar phrase',
      tone: 'mint',
    })
  }
  if (role === 'lead' && status === 'active') {
    const phaseBar = snapshot.barInTrack % 8
    if (phaseBar === 3 || phaseBar === 7) {
      directives.push({
        label: 'DELAY THROW',
        title: 'Phrase cadence bar boosts lead ping-pong delay send',
        tone: 'pink',
      })
    } else if (composerMoods.energy >= 0.65) {
      directives.push({
        label: 'CHORUS LIFT',
        title: 'High energy lifts lead presence and tone',
        tone: 'pink',
      })
    }
  }

  const txBars =
    plan?.transition?.barsToNext ??
    (snapshot.inTransitionZone ? snapshot.barsToTransition : undefined)
  if (txBars !== undefined && txBars <= 4) {
    const txStyle = plan?.transition?.style ?? snapshot.next.transitionStyle
    const txDir = transitionDirectiveForPart(role, txStyle, txBars)
    if (txDir !== undefined) directives.push(txDir)
  }

  return {
    role,
    status,
    statusLabel,
    sectionName: section.name,
    sectionRole,
    barInSection,
    sectionBars,
    phraseBars,
    barInPhrase,
    windowLabel,
    patternName,
    patternSource: found?.source,
    patternMode,
    patternNote: pattern?.note,
    patternBarIndex,
    patternBarCount,
    patternPool,
    passNumber,
    isRepeatPass,
    turnChancePct,
    notesKept,
    notesTotal,
    densityIgnored,
    degreeMap,
    riggingSteps,
    fillName,
    fillLands: fillPattern?.lands,
    fillActiveNow,
    preDropRollActive,
    stepRows,
    progression,
    chordLabel: plan?.chord,
    chordEnrichment,
    composerMoods,
    targetVelocity,
    composerRange,
    transpose,
    harmonicGuide,
    directives,
  }
}
