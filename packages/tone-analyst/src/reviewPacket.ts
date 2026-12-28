import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  type ProductionMode,
  resolveProduction,
  type Rig,
  songSession,
  type Sound,
} from '@heygrady/tone-session'
import {
  type BarInspection,
  compose,
  type ComposeOptions,
  findMoods,
  type FormName,
  type Library,
  type SongSheet,
  startSong,
  type StyleName,
} from '@heygrady/tone-song'
import { listen } from './check.js'
import { type Measures, rounded, SILENCE, truePeakOf } from './measure.js'
import { drawScore, drawSpectrum } from './pictures.js'
import { toWav } from './wav.js'

/** Non-overlapping issue taxonomy defined in `docs/label-mining/policy.md`. */
export const REVIEW_ISSUE_KINDS = [
  'dropout_or_silence',
  'clipping_or_distortion',
  'mud_or_masking',
  'ear_fatigue_harshness',
  'repetitive_bass_or_groove',
  'harmonic_clash',
  'awkward_transition',
  'flat_dynamics',
] as const

export type ReviewIssueKind = (typeof REVIEW_ISSUE_KINDS)[number]

/** RMS threshold (dBFS) below which a bar counts as silent. */
export const SILENT_BAR_RMS_DB = -55
/** Minimum contiguous duration (seconds) to flag a silence gap. */
export const SILENCE_GAP_MIN_SECONDS = 1.5

export interface BarTimelineEntry {
  readonly bar: number
  readonly startSec: number
  readonly endSec: number
  readonly rmsDb: number
  readonly peakDbTp: number
  readonly isSilent: boolean
  readonly hasNan: boolean
  readonly section?: string | undefined
  readonly sectionRole?: string | undefined
  readonly chord?: string | undefined
  readonly patterns?: Readonly<Record<string, string>> | undefined
}

export interface SilenceGap {
  readonly fromBar: number
  readonly toBar: number
  readonly startSec: number
  readonly endSec: number
  readonly durationSec: number
}

export interface ReviewPacketMetadata {
  readonly name: string
  readonly sheet: string
  readonly style: string
  readonly rig: string
  readonly key: string
  readonly tempo: number
  readonly seed: string
  readonly fromBar?: number | undefined
  readonly bars: number
  readonly production: ProductionMode
  readonly sampleRate: number
  readonly durationSec: number
}

export interface TelemetryReport {
  readonly kind?: string | undefined
  readonly tags?: readonly string[] | undefined
  readonly note?: string | undefined
  readonly bar?: number | undefined
  readonly raw?: unknown
}

export interface ReviewPacket {
  readonly schemaVersion: '1'
  readonly metadata: ReviewPacketMetadata
  readonly measures: {
    readonly mix: Measures
    readonly peakDbTp: number
    readonly pushed: number
    readonly parts: Readonly<Record<string, Measures>>
  }
  readonly barTimeline: readonly BarTimelineEntry[]
  readonly silenceGaps: readonly SilenceGap[]
  readonly nanCount: number
  readonly telemetry?: TelemetryReport | undefined
}

/** Strict JSON Schema for Turn 1 describe-then-decide + diagnostic replies. */
export const REVIEW_ANSWER_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'ToneStudioReviewAnswerV1',
  type: 'object',
  additionalProperties: false,
  required: ['description', 'issues', 'verdict', 'sure', 'diagnostics'],
  properties: {
    description: {
      type: 'string',
      description:
        'Objective description of raw audio and symbolic facts before any judgment.',
    },
    issues: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['kind', 'size', 'where', 'evidence'],
        properties: {
          kind: { type: 'string', enum: [...REVIEW_ISSUE_KINDS] },
          size: { type: 'string', enum: ['minor', 'moderate', 'severe'] },
          where: {
            type: 'object',
            additionalProperties: false,
            required: ['bars', 'part'],
            properties: {
              bars: {
                type: 'array',
                items: { type: 'integer', minimum: 0 },
                minItems: 2,
                maxItems: 2,
              },
              part: { type: 'string' },
            },
          },
          evidence: { type: 'string' },
        },
      },
    },
    verdict: {
      type: 'string',
      enum: ['ship', 'tune', 'reject', 'unclear'],
    },
    sure: {
      type: 'string',
      enum: ['yes', 'lean', 'no'],
    },
    diagnostics: {
      type: 'object',
      additionalProperties: false,
      required: [
        'honestFit',
        'tediousFormat',
        'handlerCouldDo',
        'formatImprovements',
        'shadowDomain',
      ],
      properties: {
        honestFit: { type: 'string' },
        tediousFormat: { type: 'string' },
        handlerCouldDo: { type: 'string' },
        formatImprovements: { type: 'string' },
        shadowDomain: { type: 'string' },
      },
    },
  },
} as const

function dBFromPower(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return SILENCE
  return Math.max(SILENCE, 10 * Math.log10(value))
}

/** Count non-finite (`NaN` / `±Infinity`) samples in a stereo `Sound`. */
export function countNanSamples(sound: Sound): number {
  let count = 0
  for (const channel of [sound.left, sound.right]) {
    for (const sample of channel) {
      if (!Number.isFinite(sample)) count += 1
    }
  }
  return count
}

function sliceSound(sound: Sound, fromSample: number, toSample: number): Sound {
  const start = Math.max(0, Math.min(sound.left.length, fromSample))
  const end = Math.max(start, Math.min(sound.left.length, toSample))
  return {
    left: sound.left.subarray(start, end),
    right: sound.right.subarray(start, end),
  }
}

function rmsDbOf(sound: Sound): number {
  const len = Math.max(sound.left.length, sound.right.length)
  if (len === 0) return SILENCE
  let sum = 0
  let count = 0
  for (const channel of [sound.left, sound.right]) {
    for (const sample of channel) {
      if (!Number.isFinite(sample)) continue
      sum += sample * sample
      count += 1
    }
  }
  return count === 0 ? SILENCE : dBFromPower(sum / count)
}

/**
 * Compute per-bar acoustic & symbolic timeline, contiguous silence gaps (`>= 1.5s`),
 * and non-finite sample counts from a rendered mix and optional per-bar plans.
 */
export function analyzeBarTimeline(
  mix: Sound,
  sampleRate: number,
  tempo: number,
  barCount: number,
  plans?: readonly (BarInspection | undefined)[],
  extraSounds?: readonly Sound[],
  fromBar = 0
): {
  barTimeline: BarTimelineEntry[]
  silenceGaps: SilenceGap[]
  nanCount: number
} {
  const secondsPerBar = (4 * 60) / Math.max(1, tempo)
  const samplesPerBar = secondsPerBar * sampleRate
  const barTimeline: BarTimelineEntry[] = []
  let nanCount = countNanSamples(mix)
  for (const extra of extraSounds ?? []) {
    nanCount += countNanSamples(extra)
  }

  for (let i = 0; i < barCount; i++) {
    const bar = fromBar + i
    const startSec = rounded(i * secondsPerBar)
    const endSec = rounded((i + 1) * secondsPerBar)
    const fromSample = Math.round(i * samplesPerBar)
    const toSample = Math.round((i + 1) * samplesPerBar)
    const barSound = sliceSound(mix, fromSample, toSample)
    const barNans = countNanSamples(barSound)
    const rmsDb = rounded(rmsDbOf(barSound))
    const peakDbTp =
      barSound.left.length > 0 && barNans === 0
        ? rounded(truePeakOf(barSound))
        : SILENCE
    const plan = plans?.[i]
    const patterns: Record<string, string> = {}
    if (plan) {
      for (const [part, name] of Object.entries(plan.patterns)) {
        if (name !== undefined) patterns[part] = name
      }
    }
    barTimeline.push({
      bar,
      startSec,
      endSec,
      rmsDb,
      peakDbTp,
      isSilent: rmsDb < SILENT_BAR_RMS_DB,
      hasNan: barNans > 0,
      ...(plan?.section !== undefined ? { section: plan.section } : {}),
      ...(plan?.sectionRole !== undefined
        ? { sectionRole: plan.sectionRole }
        : {}),
      ...(plan?.chord !== undefined ? { chord: plan.chord } : {}),
      ...(Object.keys(patterns).length > 0 ? { patterns } : {}),
    })
  }

  const silenceGaps: SilenceGap[] = []
  let gapStartIdx: number | undefined
  for (let i = 0; i < barTimeline.length; i++) {
    const entry = barTimeline[i]
    if (entry === undefined) continue
    if (entry.isSilent) {
      if (gapStartIdx === undefined) gapStartIdx = i
    } else if (gapStartIdx !== undefined) {
      const first = barTimeline[gapStartIdx]
      const last = barTimeline[i - 1]
      if (first && last) {
        const durationSec = rounded(last.endSec - first.startSec)
        if (durationSec >= SILENCE_GAP_MIN_SECONDS) {
          silenceGaps.push({
            fromBar: first.bar,
            toBar: last.bar + 1,
            startSec: first.startSec,
            endSec: last.endSec,
            durationSec,
          })
        }
      }
      gapStartIdx = undefined
    }
  }
  if (gapStartIdx !== undefined) {
    const first = barTimeline[gapStartIdx]
    const last = barTimeline.at(-1)
    if (first && last) {
      const durationSec = rounded(last.endSec - first.startSec)
      if (durationSec >= SILENCE_GAP_MIN_SECONDS) {
        silenceGaps.push({
          fromBar: first.bar,
          toBar: last.bar + 1,
          startSec: first.startSec,
          endSec: last.endSec,
          durationSec,
        })
      }
    }
  }

  return { barTimeline, silenceGaps, nanCount }
}

/**
 * Format a `ReviewPacket` as clean Markdown containing raw acoustic and symbolic
 * facts only (zero pre-computed verdicts or target judgments).
 */
export function formatReviewPacketMarkdown(packet: ReviewPacket): string {
  const { metadata, measures, barTimeline, silenceGaps, nanCount, telemetry } =
    packet
  const lines: string[] = [
    `# Review Packet: ${metadata.name}`,
    '',
    `- **Sheet:** ${metadata.sheet} · **Style:** ${metadata.style} · **Rig:** ${metadata.rig}`,
    `- **Key:** ${metadata.key} · **Tempo:** ${metadata.tempo} BPM · **Seed:** ${metadata.seed}`,
    `- **Window:** bars ${metadata.fromBar ?? 0}..${(metadata.fromBar ?? 0) + metadata.bars} (${metadata.bars} bars, ${metadata.durationSec}s @ ${metadata.sampleRate} Hz) · **Production:** ${metadata.production}`,
    '',
    '## Master Measurements (Raw)',
    '',
    `- **Integrated loudness:** ${measures.mix.loudness} LUFS (loudest 0.4s: ${measures.mix.loudest} LUFS)`,
    `- **Peak:** ${measures.mix.peak} dBFS · **True Peak:** ${measures.peakDbTp} dBTP · **Pushed:** ${measures.pushed} dBFS`,
    `- **Width:** ${measures.mix.width}% · **Lean:** ${measures.mix.lean} dB`,
    `- **Bands (low / mid / high):** ${measures.mix.low} / ${measures.mix.middle} / ${measures.mix.high} dB`,
    `- **Non-finite samples (` + '`NaN`/`Infinity`' + `):** ${nanCount}`,
    `- **Silence gaps (>= ${SILENCE_GAP_MIN_SECONDS}s, RMS < ${SILENT_BAR_RMS_DB} dB):** ${silenceGaps.length === 0 ? 'none' : silenceGaps.map((g) => `bars ${g.fromBar}..${g.toBar} (${g.durationSec}s)`).join(', ')}`,
  ]

  const partEntries = Object.entries(measures.parts)
  if (partEntries.length > 0) {
    lines.push(
      '',
      '## Stem Measurements (Raw)',
      '',
      '| Part | LUFS | Peak dBFS | Low | Mid | High | Width |',
      '| --- | ---: | ---: | ---: | ---: | ---: | ---: |'
    )
    for (const [part, m] of partEntries) {
      lines.push(
        `| ${part} | ${m.loudness} | ${m.peak} | ${m.low} | ${m.middle} | ${m.high} | ${m.width}% |`
      )
    }
  }

  if (telemetry) {
    lines.push(
      '',
      '## Listener Telemetry Report (Unverified Context)',
      '',
      `- **Kind:** ${telemetry.kind ?? 'unknown'} · **Tags:** ${telemetry.tags?.join(', ') || 'none'}${telemetry.bar !== undefined ? ` · **Bar:** ${telemetry.bar}` : ''}`,
      ...(telemetry.note ? [`- **Note:** ${telemetry.note}`] : [])
    )
  }

  lines.push(
    '',
    '## Per-Bar Acoustic & Symbolic Timeline',
    '',
    '| Bar | Time (s) | RMS dB | Peak dBTP | Flags | Section | Chord | Patterns |',
    '| ---: | --- | ---: | ---: | --- | --- | --- | --- |'
  )
  for (const row of barTimeline) {
    const flags: string[] = []
    if (row.hasNan) flags.push('NAN')
    if (row.isSilent) flags.push('SILENT')
    const patterns = row.patterns
      ? Object.entries(row.patterns)
          .map(([p, name]) => `${p}:${name}`)
          .join(', ')
      : ''
    const sec = row.sectionRole
      ? `${row.section ?? ''} (${row.sectionRole})`
      : (row.section ?? '')
    lines.push(
      `| ${row.bar} | ${row.startSec}–${row.endSec} | ${row.rmsDb} | ${row.peakDbTp} | ${flags.join(',') || '-'} | ${sec || '-'} | ${row.chord ?? '-'} | ${patterns || '-'} |`
    )
  }

  lines.push('')
  return lines.join('\n')
}

export interface LoadedTelemetry {
  readonly sheet?: string | undefined
  readonly style?: StyleName | undefined
  readonly form?: FormName | undefined
  readonly key?: string | undefined
  readonly tempo?: number | undefined
  readonly rig?: string | undefined
  readonly seed?: string | undefined
  readonly bar?: number | undefined
  readonly report: TelemetryReport
}

/** Load one JSONL event from a DJ telemetry file (0-indexed from the start, or negative from end). */
export async function loadTelemetryEntry(
  jsonlPath: string,
  index = -1
): Promise<LoadedTelemetry> {
  const rawText = await readFile(jsonlPath, 'utf8')
  const rows = rawText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
  if (rows.length === 0) {
    throw new Error(`${jsonlPath}: no telemetry entries found`)
  }
  const resolved = index < 0 ? rows.length + index : index
  const line = rows[resolved]
  if (line === undefined) {
    throw new Error(
      `${jsonlPath}: telemetry index ${index} out of range (0..${rows.length - 1})`
    )
  }
  const event = JSON.parse(line) as Record<string, unknown>
  const current =
    (event['current'] as Record<string, unknown> | undefined) ??
    ((event['snapshot'] as Record<string, unknown> | undefined)?.['current'] as
      | Record<string, unknown>
      | undefined)
  const deckSheet = current?.['sheet'] as
    | Record<string, unknown>
    | string
    | undefined
  const tags = Array.isArray(event['tags'])
    ? event['tags'].filter((t): t is string => typeof t === 'string')
    : typeof event['tag'] === 'string'
      ? event['tag']
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t.length > 0)
      : undefined
  const sheet =
    typeof event['sheet'] === 'string'
      ? event['sheet']
      : typeof deckSheet === 'string'
        ? deckSheet
        : typeof deckSheet?.['name'] === 'string'
          ? deckSheet['name']
          : undefined
  const rawStyle =
    typeof event['style'] === 'string'
      ? event['style']
      : typeof current?.['style'] === 'string'
        ? current['style']
        : undefined
  const style = rawStyle as StyleName | undefined
  const form =
    typeof current?.['form'] === 'string'
      ? (current['form'] as FormName)
      : undefined
  const key = typeof current?.['key'] === 'string' ? current['key'] : undefined
  const tempo =
    typeof current?.['tempo'] === 'number' ? current['tempo'] : undefined
  const rig =
    typeof event['rig'] === 'string'
      ? event['rig']
      : typeof current?.['rigId'] === 'string'
        ? current['rigId']
        : undefined
  const seed =
    typeof event['seed'] === 'string'
      ? event['seed']
      : typeof current?.['seed'] === 'string'
        ? current['seed']
        : undefined
  const bar = typeof event['bar'] === 'number' ? event['bar'] : undefined

  return {
    sheet,
    style,
    form,
    key,
    tempo,
    rig,
    seed,
    bar,
    report: {
      kind: typeof event['kind'] === 'string' ? event['kind'] : undefined,
      tags,
      note: typeof event['note'] === 'string' ? event['note'] : undefined,
      bar,
      raw: event,
    },
  }
}

export interface BuildReviewPacketOptions {
  readonly sheet: SongSheet
  readonly library: Library
  readonly rig: Rig
  readonly rigName: string
  readonly seed?: string | undefined
  readonly from?: number | undefined
  readonly bars?: number | undefined
  readonly production?: ProductionMode | undefined
  readonly outDir?: string | undefined
  readonly name?: string | undefined
  readonly telemetry?: TelemetryReport | undefined
}

/**
 * Render a song excerpt via `songSession` and assemble the full non-circular
 * review packet (`mix.wav`, solo stems, `score.png`, `spectrum.png`,
 * `review-packet.json`, `review-packet.md`, `answer-schema.json`).
 */
export async function buildReviewPacket(
  options: BuildReviewPacketOptions
): Promise<{
  packet: ReviewPacket
  files: Map<string, Uint8Array | string>
}> {
  const fromBar = Math.max(0, Math.floor(options.from ?? 0))
  const barCount = options.bars ?? 32
  const production: ProductionMode = options.production ?? 'studio'
  const seed = options.seed ?? options.sheet.seed
  const name = options.name ?? options.sheet.name

  const baseSession = songSession(options.sheet, options.library, options.rig, {
    seed,
    bars: fromBar === 0 ? barCount : 1,
    production,
  })
  const prod = resolveProduction(production)
  const composeOptions: ComposeOptions | undefined =
    prod.humanize !== undefined ||
    prod.effects ||
    prod.breathe ||
    prod.interlock
      ? {
          ...(prod.humanize !== undefined && { humanize: prod.humanize }),
          ...(prod.effects && { effects: true }),
          ...(prod.breathe && { breathe: true }),
          ...(prod.interlock && { interlock: true }),
        }
      : undefined
  const session =
    fromBar === 0
      ? baseSession
      : {
          ...baseSession,
          clips: compose(
            options.sheet,
            options.library,
            seed,
            { from: fromBar, to: fromBar + barCount },
            composeOptions
          ),
          moods: Array.from({ length: barCount + 1 }, (_, i) =>
            findMoods(options.sheet, fromBar + i)
          ).flatMap((m) => (m === undefined ? [] : [m])),
        }
  const piece = await listen(session)
  const { tape, mix, pushed, parts } = piece

  const song = startSong([options.sheet], options.library, seed, {
    effects: production !== 'raw',
    breathe: production !== 'raw',
    interlock: production !== 'raw',
  })
  const plans: (BarInspection | undefined)[] = []
  for (let i = 0; i < barCount; i++) {
    plans.push(song.findPlan(fromBar + i))
  }

  const { barTimeline, silenceGaps, nanCount } = analyzeBarTimeline(
    tape.mix,
    tape.sampleRate,
    options.sheet.tempo,
    barCount,
    plans,
    Object.values(tape.parts),
    fromBar
  )

  const durationSec = rounded(tape.mix.left.length / tape.sampleRate)
  const peakDbTp =
    tape.mix.left.length > 0 && countNanSamples(tape.mix) === 0
      ? rounded(truePeakOf(tape.mix))
      : SILENCE

  const packet: ReviewPacket = {
    schemaVersion: '1',
    metadata: {
      name,
      sheet: options.sheet.name,
      style: options.sheet.style,
      rig: options.rigName,
      key: options.sheet.key,
      tempo: options.sheet.tempo,
      seed,
      fromBar,
      bars: barCount,
      production,
      sampleRate: tape.sampleRate,
      durationSec,
    },
    measures: { mix, peakDbTp, pushed, parts },
    barTimeline,
    silenceGaps,
    nanCount,
    ...(options.telemetry !== undefined
      ? { telemetry: options.telemetry }
      : {}),
  }

  const files = new Map<string, Uint8Array | string>([
    ['mix.wav', toWav(tape.mix, tape.sampleRate)],
    ...Object.entries(tape.parts).map(
      ([part, sound]) => [`${part}.wav`, toWav(sound, tape.sampleRate)] as const
    ),
    ['score.png', drawScore(piece)],
    ['spectrum.png', drawSpectrum(piece)],
    ['review-packet.json', `${JSON.stringify(packet, null, 2)}\n`],
    ['review-packet.md', formatReviewPacketMarkdown(packet)],
    [
      'answer-schema.json',
      `${JSON.stringify(REVIEW_ANSWER_SCHEMA, null, 2)}\n`,
    ],
  ])

  if (options.outDir !== undefined) {
    await mkdir(options.outDir, { recursive: true })
    for (const [filename, content] of files) {
      await writeFile(join(options.outDir, filename), content)
    }
  }

  return { packet, files }
}
