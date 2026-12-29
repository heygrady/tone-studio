import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  type ProductionMode,
  type Rig,
  type Session,
  songSession,
} from '@heygrady/tone-session'
import type { Library, SongSheet } from '@heygrady/tone-song'
import { listen } from './check.js'
import { findErrors, type Listening } from './faults.js'
import {
  loudnessOverTime,
  type Measures,
  rounded,
  truePeakOf,
} from './measure.js'

export type AuditStatus = 'PASS' | 'WARN' | 'FAIL'

/** Reusable mix and mastering benchmark targets for synthwave/electronic catalogs. */
export interface AuditTargets {
  readonly lufsMin: number
  readonly lufsMax: number
  readonly lufsSpreadMax: number
  readonly peakMax: number
  readonly pushedMax: number
  readonly widthMin: number
  readonly crestMin: number
  readonly crestMax: number
  /** Maximum acceptable dB amount by which `chords` may exceed `bass` when both are audible. */
  readonly chordsOverBassMaxDb: number
  /** Maximum acceptable low-end (`< 200 Hz`) relative level (dB) on non-bass/non-drum stems. */
  readonly nonBassLowMax: number
  /** Expected mix low-end range relative to total power (dB). */
  readonly mixLowMin: number
  readonly mixLowMax: number
  /** Expected mix high-end range relative to total power (dB). */
  readonly mixHighMin: number
  readonly mixHighMax: number
  /** Acceptable fraction of rests inside active `lead` clips (`0..1`). */
  readonly leadRestMin: number
  readonly leadRestMax: number
  /** Minimum contrast (dB) between the loudest 25% and quietest 25% of blocks. */
  readonly dynamicArcMin: number
}

export const SYNTHWAVE_TARGETS: AuditTargets = {
  lufsMin: -18.5,
  lufsMax: -13.5,
  lufsSpreadMax: 4.5,
  peakMax: -1.0,
  pushedMax: 0,
  widthMin: 15,
  crestMin: 2.0,
  crestMax: 7.5,
  chordsOverBassMaxDb: 2.0,
  nonBassLowMax: -6.0,
  mixLowMin: -11.0,
  mixLowMax: -1.0,
  mixHighMin: -20.0,
  mixHighMax: -4.0,
  leadRestMin: 0.15,
  leadRestMax: 0.75,
  dynamicArcMin: 1.5,
}

/**
 * Computes the rest ratio (`0..1`) across active `lead` clips.
 * Returns `undefined` when a session has no `lead` clips or no lead notes.
 */
export function computeLeadRestRatio(
  clips: Session['clips'],
  stepsPerBar = STEPS_PER_BAR
): number | undefined {
  let totalSteps = 0
  let coveredSteps = 0
  let hasNotes = false

  for (const clip of clips) {
    if (clip.part !== 'lead' || clip.bars <= 0 || clip.notes.length === 0) {
      continue
    }
    hasNotes = true
    const length = clip.bars * stepsPerBar
    const covered = new Uint8Array(length)
    for (const note of clip.notes) {
      const start = Math.max(0, Math.floor(note.step))
      const end = Math.min(length, Math.ceil(note.step + note.length))
      for (let step = start; step < end; step++) {
        covered[step] = 1
      }
    }
    totalSteps += length
    for (const flag of covered) {
      coveredSteps += flag
    }
  }

  if (!hasNotes || totalSteps === 0) return undefined
  return rounded(((totalSteps - coveredSteps) / totalSteps) * 100) / 100
}

/**
 * Computes dynamic arc (dB): difference between mean of the loudest 25% and
 * mean of the quietest 25% of audible 0.4s blocks.
 */
export function computeDynamicArc(
  sound: { readonly left: Float32Array; readonly right: Float32Array },
  sampleRate: number
): number {
  const audible = loudnessOverTime(sound, sampleRate)
    .filter((value) => value > -60)
    .toSorted((a, b) => a - b)
  if (audible.length < 4) return 0
  const sliceSize = Math.max(1, Math.floor(audible.length * 0.25))
  const quiet = audible.slice(0, sliceSize)
  const loud = audible.slice(audible.length - sliceSize)
  const mean = (values: readonly number[]) =>
    values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length)
  return rounded(mean(loud) - mean(quiet))
}

export interface InterlockMetrics {
  /** Fraction of `lead` note onsets where an `arp` note attacks on the same step (`0` = perfect hocket, `1` = full collision). */
  readonly leadArpCollisionRatio: number
  /** Minimum semitone distance `(leadNote - maxSimultaneousChordNote)` across overlapping steps (`null` if no overlap). */
  readonly melodyChordClearance: number | null
  /** Fraction of `bass` note onsets locked to a kick (`MIDI 36`) hit or clean off-beat slot (`step % 4 !== 0`). */
  readonly kickBassLockRatio: number
}

const KICK_NOTE = 36

interface TimedNote {
  readonly start: number
  readonly end: number
  readonly note: number
}

function collectTimedNotes(
  clips: Session['clips'],
  stepsPerBar = STEPS_PER_BAR
): Map<string, TimedNote[]> {
  const cursorByPart = new Map<string, number>()
  const notesByPart = new Map<string, TimedNote[]>()
  for (const clip of clips) {
    const offset = cursorByPart.get(clip.part) ?? 0
    const list = notesByPart.get(clip.part) ?? []
    for (const n of clip.notes) {
      const start = offset + n.step
      list.push({ start, end: start + n.length, note: n.note })
    }
    notesByPart.set(clip.part, list)
    cursorByPart.set(clip.part, offset + clip.bars * stepsPerBar)
  }
  return notesByPart
}

/**
 * Computes structural interlocking and voicing separation metrics across a
 * session's `lead`, `arp`, `chords`, `bass`, and `drums` clips.
 */
export function computeInterlockMetrics(
  clips: Session['clips'],
  stepsPerBar = STEPS_PER_BAR
): InterlockMetrics {
  const byPart = collectTimedNotes(clips, stepsPerBar)
  const leadNotes = byPart.get('lead') ?? []
  const arpNotes = byPart.get('arp') ?? []
  const chordNotes = byPart.get('chords') ?? []
  const bassNotes = byPart.get('bass') ?? []
  const drumNotes = byPart.get('drums') ?? []

  // 1. Lead / arp onset collision ratio
  const arpOnsets = new Set(arpNotes.map((n) => Math.round(n.start)))
  let collisions = 0
  for (const lead of leadNotes) {
    if (arpOnsets.has(Math.round(lead.start))) collisions++
  }
  const leadArpCollisionRatio =
    leadNotes.length === 0
      ? 0
      : rounded((collisions / leadNotes.length) * 100) / 100

  // 2. Minimum melody-over-chord semitone clearance across overlapping windows
  let minClearance: number | null = null
  for (const lead of leadNotes) {
    let maxChord: number | null = null
    for (const chord of chordNotes) {
      if (chord.start < lead.end && chord.end > lead.start) {
        if (maxChord === null || chord.note > maxChord) maxChord = chord.note
      }
    }
    if (maxChord !== null) {
      const clearance = lead.note - maxChord
      if (minClearance === null || clearance < minClearance) {
        minClearance = clearance
      }
    }
  }

  // 3. Kick-locked bass ratio (either on a kick hit or cleanly off-beat)
  const kickOnsets = new Set(
    drumNotes
      .filter((n) => n.note === KICK_NOTE)
      .map((n) => Math.round(n.start))
  )
  let locked = 0
  for (const bass of bassNotes) {
    const step = Math.round(bass.start)
    if (kickOnsets.has(step) || step % 4 !== 0) locked++
  }
  const kickBassLockRatio =
    bassNotes.length === 0
      ? 1
      : rounded((locked / bassNotes.length) * 100) / 100

  return {
    leadArpCollisionRatio,
    melodyChordClearance: minClearance,
    kickBassLockRatio,
  }
}

export interface DnaSpreadResult {
  readonly spread: number
  readonly ok: boolean
}

/**
 * Safety gate for per-song Timbral DNA sweeps: checks that the spread between
 * quietest and loudest rendered takes stays within `maxSpreadDb` (default 3.0 dB).
 */
export function checkDnaSpread(
  loudnesses: readonly number[],
  maxSpreadDb = 3.0
): DnaSpreadResult {
  if (loudnesses.length < 2) return { spread: 0, ok: true }
  const spread = rounded(Math.max(...loudnesses) - Math.min(...loudnesses))
  return { spread, ok: spread <= maxSpreadDb }
}

const LOW_END_OWNERS = new Set(['bass', 'drums', 'kick', 'sub', 'percussion'])

export interface MetricCheck {
  readonly metric: string
  readonly value: string
  readonly target: string
  readonly status: AuditStatus
  readonly note?: string
}

export interface MaskingFinding {
  readonly part: string
  readonly lowDb: number
  readonly limitDb: number
}

export interface SheetAudit {
  readonly name: string
  readonly status: AuditStatus
  readonly mix: Measures
  readonly pushed: number
  readonly crest: number
  readonly truePeakDb?: number | undefined
  readonly bassVsChordsDb?: number | undefined
  readonly leadRestRatio?: number | undefined
  readonly dynamicArcDb?: number | undefined
  readonly interlock?: InterlockMetrics | undefined
  readonly errors: readonly string[]
  readonly masking: readonly MaskingFinding[]
  readonly checks: readonly MetricCheck[]
  readonly recommendations: readonly string[]
}

export interface CatalogAudit {
  readonly rigName: string
  readonly bars: number
  readonly targets: AuditTargets
  readonly status: AuditStatus
  readonly lufsMin: number
  readonly lufsMax: number
  readonly lufsSpread: number
  readonly spreadStatus: AuditStatus
  readonly sheets: readonly SheetAudit[]
  readonly recommendations: readonly string[]
}

function worstStatus(statuses: readonly AuditStatus[]): AuditStatus {
  if (statuses.includes('FAIL')) return 'FAIL'
  if (statuses.includes('WARN')) return 'WARN'
  return 'PASS'
}

/** Checks a single rendered sheet against the benchmark targets. */
export function evaluateSheet(
  name: string,
  listening: Pick<Listening, 'mix' | 'pushed' | 'parts'> & {
    errors?: readonly string[]
    truePeakDb?: number | undefined
    leadRestRatio?: number | undefined
    dynamicArcDb?: number | undefined
    interlock?: InterlockMetrics | undefined
  },
  targets: AuditTargets = SYNTHWAVE_TARGETS
): SheetAudit {
  const {
    mix,
    pushed,
    parts,
    truePeakDb,
    leadRestRatio,
    dynamicArcDb,
    interlock,
  } = listening
  const errors = listening.errors ?? []
  const crest = rounded(mix.loudest - mix.loudness)
  const recommendations: string[] = []

  const masking: MaskingFinding[] = []
  for (const [part, measures] of Object.entries(parts)) {
    if (LOW_END_OWNERS.has(part)) continue
    if (measures.loudness <= -55) continue
    if (measures.low > targets.nonBassLowMax) {
      masking.push({
        part,
        lowDb: measures.low,
        limitDb: targets.nonBassLowMax,
      })
    }
  }

  const lufsStatus: AuditStatus =
    mix.loudness < targets.lufsMin - 2 || mix.loudness > targets.lufsMax + 2
      ? 'FAIL'
      : mix.loudness < targets.lufsMin || mix.loudness > targets.lufsMax
        ? 'WARN'
        : 'PASS'
  if (mix.loudness < targets.lufsMin) {
    recommendations.push(
      `${name}: raise loudness from ${mix.loudness} LUFS toward ${targets.lufsMin}..${targets.lufsMax} LUFS`
    )
  } else if (mix.loudness > targets.lufsMax) {
    recommendations.push(
      `${name}: lower loudness from ${mix.loudness} LUFS to keep headroom`
    )
  }

  const effectivePeak = truePeakDb ?? mix.peak
  const peakStatus: AuditStatus =
    pushed > targets.pushedMax || effectivePeak > 0
      ? 'FAIL'
      : effectivePeak > targets.peakMax
        ? 'WARN'
        : 'PASS'
  if (peakStatus !== 'PASS') {
    recommendations.push(
      `${name}: tame peak (${mix.peak} dBFS${truePeakDb !== undefined ? `, ${truePeakDb} dBTP` : ''}, pushed ${pushed} dBFS) below ${targets.peakMax} dBFS`
    )
  }

  const widthStatus: AuditStatus =
    mix.width < targets.widthMin * 0.6
      ? 'FAIL'
      : mix.width < targets.widthMin
        ? 'WARN'
        : 'PASS'
  if (widthStatus !== 'PASS') {
    recommendations.push(
      `${name}: widen stereo image (${mix.width}% < ${targets.widthMin}%) with chorus/panning`
    )
  }

  const crestStatus: AuditStatus =
    crest < targets.crestMin || crest > targets.crestMax ? 'WARN' : 'PASS'
  if (crest < targets.crestMin) {
    recommendations.push(
      `${name}: dynamic range is flat/brickwalled (${crest} dB < ${targets.crestMin} dB)`
    )
  } else if (crest > targets.crestMax) {
    recommendations.push(
      `${name}: dynamic range is wide (${crest} dB > ${targets.crestMax} dB); tighten calm-vs-peak balance`
    )
  }

  const spectralLowBad =
    mix.low < targets.mixLowMin || mix.low > targets.mixLowMax
  const spectralHighBad =
    mix.high < targets.mixHighMin || mix.high > targets.mixHighMax
  const spectralStatus: AuditStatus =
    spectralLowBad || spectralHighBad ? 'WARN' : 'PASS'
  if (mix.low > targets.mixLowMax) {
    recommendations.push(
      `${name}: mix is low-heavy (${mix.low} dB > ${targets.mixLowMax} dB); carve sub/low-mid buildup`
    )
  } else if (mix.low < targets.mixLowMin) {
    recommendations.push(
      `${name}: mix is thin in the lows (${mix.low} dB < ${targets.mixLowMin} dB)`
    )
  }
  if (mix.high > targets.mixHighMax) {
    recommendations.push(
      `${name}: mix is bright/brittle (${mix.high} dB > ${targets.mixHighMax} dB); add gentle top-end roll-off`
    )
  } else if (mix.high < targets.mixHighMin) {
    recommendations.push(
      `${name}: mix is dark/dull (${mix.high} dB < ${targets.mixHighMin} dB)`
    )
  }

  const maskingStatus: AuditStatus = masking.length > 0 ? 'WARN' : 'PASS'
  for (const item of masking) {
    recommendations.push(
      `${name}: high-pass '${item.part}' (low energy ${item.lowDb} dB > ${item.limitDb} dB limit) to clear bass/kick`
    )
  }

  const bassPart = parts['bass']
  const chordsPart = parts['chords']
  const bassVsChordsDb =
    bassPart !== undefined &&
    chordsPart !== undefined &&
    bassPart.loudness > -55 &&
    chordsPart.loudness > -55
      ? rounded(chordsPart.loudness - bassPart.loudness)
      : undefined
  const balanceStatus: AuditStatus =
    bassVsChordsDb !== undefined && bassVsChordsDb > targets.chordsOverBassMaxDb
      ? 'WARN'
      : 'PASS'
  if (
    bassVsChordsDb !== undefined &&
    bassVsChordsDb > targets.chordsOverBassMaxDb
  ) {
    recommendations.push(
      `${name}: chords sit ${bassVsChordsDb} dB above bass (> ${targets.chordsOverBassMaxDb} dB); lift bass or tuck chords`
    )
  }

  const errorStatus: AuditStatus = errors.length > 0 ? 'FAIL' : 'PASS'
  if (errors.length > 0) {
    recommendations.push(`${name}: fix ${errors.length} error(s): ${errors[0]}`)
  }

  const restStatus: AuditStatus =
    leadRestRatio === undefined
      ? 'PASS'
      : leadRestRatio < targets.leadRestMin ||
          leadRestRatio > targets.leadRestMax
        ? 'WARN'
        : 'PASS'
  if (leadRestRatio !== undefined && leadRestRatio < targets.leadRestMin) {
    recommendations.push(
      `${name}: lead has too few rests (${Math.round(leadRestRatio * 100)}% < ${Math.round(targets.leadRestMin * 100)}%); add breathing room`
    )
  } else if (
    leadRestRatio !== undefined &&
    leadRestRatio > targets.leadRestMax
  ) {
    recommendations.push(
      `${name}: lead is very sparse (${Math.round(leadRestRatio * 100)}% > ${Math.round(targets.leadRestMax * 100)}% rests)`
    )
  }

  const arcStatus: AuditStatus =
    dynamicArcDb === undefined
      ? 'PASS'
      : dynamicArcDb < targets.dynamicArcMin
        ? 'WARN'
        : 'PASS'
  if (dynamicArcDb !== undefined && dynamicArcDb < targets.dynamicArcMin) {
    recommendations.push(
      `${name}: dynamic arc is flat (${dynamicArcDb} dB < ${targets.dynamicArcMin} dB between quietest & loudest 25% of bars)`
    )
  }

  const clearance = interlock?.melodyChordClearance ?? null
  const voicingStatus: AuditStatus =
    clearance !== null && clearance < 0 ? 'WARN' : 'PASS'
  if (clearance !== null && clearance < 0) {
    recommendations.push(
      `${name}: chords rise above the lead (clearance ${clearance} st < 0); enable interlock voicing or drop chords an octave`
    )
  }

  const checks: MetricCheck[] = [
    {
      metric: 'loudness',
      value: `${mix.loudness} LUFS`,
      target: `${targets.lufsMin}..${targets.lufsMax} LUFS`,
      status: lufsStatus,
    },
    {
      metric: 'peak',
      value:
        truePeakDb !== undefined
          ? `${truePeakDb} dBTP (pushed ${pushed})`
          : `${mix.peak} dBFS (pushed ${pushed})`,
      target: `<= ${targets.peakMax} dBFS, pushed <= ${targets.pushedMax}`,
      status: peakStatus,
    },
    {
      metric: 'width',
      value: `${mix.width}%`,
      target: `>= ${targets.widthMin}%`,
      status: widthStatus,
    },
    {
      metric: 'crest',
      value: `${crest} dB`,
      target: `${targets.crestMin}..${targets.crestMax} dB`,
      status: crestStatus,
    },
    {
      metric: 'spectral',
      value: `${mix.low} / ${mix.middle} / ${mix.high} dB`,
      target: `low ${targets.mixLowMin}..${targets.mixLowMax}, high ${targets.mixHighMin}..${targets.mixHighMax}`,
      status: spectralStatus,
    },
    {
      metric: 'masking',
      value:
        masking.length === 0
          ? 'clean'
          : masking.map((m) => `${m.part}(${m.lowDb}dB)`).join(', '),
      target: `non-bass low <= ${targets.nonBassLowMax} dB`,
      status: maskingStatus,
    },
    {
      metric: 'leadRest',
      value:
        leadRestRatio === undefined
          ? 'n/a'
          : `${Math.round(leadRestRatio * 100)}%`,
      target: `${Math.round(targets.leadRestMin * 100)}..${Math.round(targets.leadRestMax * 100)}%`,
      status: restStatus,
    },
    {
      metric: 'dynamicArc',
      value: dynamicArcDb === undefined ? 'n/a' : `${dynamicArcDb} dB`,
      target: `>= ${targets.dynamicArcMin} dB`,
      status: arcStatus,
    },
    ...(interlock !== undefined
      ? [
          {
            metric: 'voicing',
            value:
              clearance === null
                ? 'n/a'
                : `${clearance} st (hocket ${Math.round((1 - interlock.leadArpCollisionRatio) * 100)}%, lock ${Math.round(interlock.kickBassLockRatio * 100)}%)`,
            target: 'clearance >= 0 st',
            status: voicingStatus,
          },
        ]
      : []),
    ...(bassVsChordsDb !== undefined
      ? [
          {
            metric: 'bassVsChords',
            value: `${bassVsChordsDb > 0 ? '+' : ''}${bassVsChordsDb} dB`,
            target: `<= +${targets.chordsOverBassMaxDb} dB`,
            status: balanceStatus,
          },
        ]
      : []),
    {
      metric: 'errors',
      value: String(errors.length),
      target: '0',
      status: errorStatus,
    },
  ]

  return {
    name,
    status: worstStatus(checks.map((c) => c.status)),
    mix,
    pushed,
    crest,
    ...(truePeakDb !== undefined && { truePeakDb }),
    ...(bassVsChordsDb !== undefined && { bassVsChordsDb }),
    ...(leadRestRatio !== undefined && { leadRestRatio }),
    ...(dynamicArcDb !== undefined && { dynamicArcDb }),
    ...(interlock !== undefined && { interlock }),
    errors,
    masking,
    checks,
    recommendations,
  }
}

export interface AuditCatalogOptions {
  readonly rigName?: string | undefined
  readonly bars?: number | undefined
  readonly seed?: string | undefined
  readonly production?: ProductionMode | undefined
  readonly targets?: AuditTargets | undefined
  readonly listenFn?:
    | ((listeningSheet: SongSheet) => Promise<Listening>)
    | undefined
}

/** Renders and evaluates a catalog of song sheets against benchmark targets. */
export async function auditCatalog(
  sheets: readonly SongSheet[],
  library: Library,
  rig: Rig,
  options: AuditCatalogOptions = {}
): Promise<CatalogAudit> {
  const rigName = options.rigName ?? 'default'
  const bars = options.bars ?? 16
  const targets = options.targets ?? SYNTHWAVE_TARGETS
  const results: SheetAudit[] = []

  for (const sheet of sheets) {
    const piece =
      options.listenFn !== undefined
        ? await options.listenFn(sheet)
        : await listen(
            songSession(sheet, library, rig, {
              seed: options.seed,
              bars,
              production: options.production ?? 'studio',
            })
          )
    const truePeakDb =
      piece.tape.mix.left.length > 0
        ? rounded(truePeakOf(piece.tape.mix))
        : undefined
    const leadRestRatio = computeLeadRestRatio(piece.session.clips)
    const dynamicArcDb =
      piece.tape.mix.left.length > 0
        ? computeDynamicArc(piece.tape.mix, piece.tape.sampleRate)
        : undefined
    const interlock = computeInterlockMetrics(piece.session.clips)
    results.push(
      evaluateSheet(
        sheet.name,
        {
          mix: piece.mix,
          pushed: piece.pushed,
          parts: piece.parts,
          truePeakDb,
          leadRestRatio,
          dynamicArcDb,
          interlock,
          errors: findErrors(piece),
        },
        targets
      )
    )
  }

  const lufsValues = results.map((r) => r.mix.loudness)
  const lufsMin = lufsValues.length > 0 ? Math.min(...lufsValues) : 0
  const lufsMax = lufsValues.length > 0 ? Math.max(...lufsValues) : 0
  const lufsSpread = rounded(lufsMax - lufsMin)
  const spreadStatus: AuditStatus =
    lufsSpread > targets.lufsSpreadMax ? 'WARN' : 'PASS'

  const recommendations = results.flatMap((r) => r.recommendations)
  if (spreadStatus !== 'PASS') {
    recommendations.unshift(
      `Catalog LUFS spread is ${lufsSpread} dB (${lufsMin}..${lufsMax} LUFS), above ${targets.lufsSpreadMax} dB target`
    )
  }

  return {
    rigName,
    bars,
    targets,
    status: worstStatus([spreadStatus, ...results.map((r) => r.status)]),
    lufsMin,
    lufsMax,
    lufsSpread,
    spreadStatus,
    sheets: results,
    recommendations,
  }
}

/** Formats a catalog audit as a concise Markdown scorecard. */
export function formatScorecard(audit: CatalogAudit): string {
  const lines = [
    `# Studio Audit Scorecard (${audit.rigName}, ${audit.bars} bars)`,
    '',
    `**Overall:** ${audit.status} · **LUFS range:** ${audit.lufsMin}..${audit.lufsMax} (spread ${audit.lufsSpread} dB, target <= ${audit.targets.lufsSpreadMax} dB — ${audit.spreadStatus})`,
    '',
    '| Sheet | Status | LUFS | Peak | Crest | Width | Low / Mid / High | Rest | Arc | Clearance | Masking | Errors |',
    '| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | ---: |',
  ]

  for (const s of audit.sheets) {
    const masking =
      s.masking.length === 0
        ? 'clean'
        : s.masking.map((m) => `${m.part} (${m.lowDb})`).join(', ')
    const rest =
      s.leadRestRatio === undefined
        ? 'n/a'
        : `${Math.round(s.leadRestRatio * 100)}%`
    const arc = s.dynamicArcDb === undefined ? 'n/a' : `${s.dynamicArcDb}`
    const clearance =
      s.interlock?.melodyChordClearance == null
        ? 'n/a'
        : `${s.interlock.melodyChordClearance} st`
    lines.push(
      `| ${s.name} | ${s.status} | ${s.mix.loudness} | ${s.mix.peak} | ${s.crest} | ${s.mix.width}% | ${s.mix.low} / ${s.mix.middle} / ${s.mix.high} | ${rest} | ${arc} | ${clearance} | ${masking} | ${s.errors.length} |`
    )
  }

  if (audit.recommendations.length > 0) {
    lines.push('', '## Top Recommendations', '')
    for (const rec of audit.recommendations.slice(0, 12)) {
      lines.push(`- ${rec}`)
    }
  } else {
    lines.push('', 'All sheets meet every synthwave benchmark target.')
  }

  return `${lines.join('\n')}\n`
}
