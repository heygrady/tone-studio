import type { DjStationId } from '@heygrady/tone-dj'
import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Sound } from '@heygrady/tone-session'
import {
  CALIBRATION_SAMPLE_RATE,
  renderTrackWindow,
  type TrackWindowReport,
} from './calibrate.js'
import {
  loudnessOverTime,
  measure,
  rounded,
  SILENCE,
  truePeakOf,
} from './measure.js'

export interface TransitionThresholds {
  readonly maxTruePeakDb?: number | undefined
  readonly minWindowLufs?: number | undefined
  readonly maxLoudnessJumpDb?: number | undefined
}

export interface ScoreTransitionOptions extends TransitionThresholds {
  readonly station: DjStationId
  readonly seed?: string | undefined
  readonly fromTrack?: number | undefined
  readonly outroBars?: number | undefined
  readonly introBars?: number | undefined
  readonly crossfadeBars?: number | undefined
  readonly fromBar?: number | undefined
  readonly toBar?: number | undefined
  readonly sampleRate?: number | undefined
  readonly wasmBytes?: ArrayBuffer | undefined
}

export interface TransitionAudioMetrics {
  readonly ok: boolean
  readonly hasNaN: boolean
  readonly truePeakDb: number
  readonly loudnessA: number
  readonly loudnessCrossfade: number
  readonly loudnessB: number
  readonly loudnessJumpDb: number
  readonly minBlockLufs: number
  readonly dropoutCount: number
  readonly issues: readonly string[]
}

export interface TransitionScoreReport extends TransitionAudioMetrics {
  readonly station: DjStationId
  readonly seed: string
  readonly fromTrack: number
  readonly toTrack: number
  readonly crossfadeBars: number
  readonly trackA: TrackWindowReport
  readonly trackB: TrackWindowReport
}

const DEFAULT_MAX_PEAK = -0.3
const DEFAULT_MIN_LUFS = -45
const DEFAULT_MAX_JUMP = 8.0

function hasNonFinite(left: Float32Array, right: Float32Array): boolean {
  for (let i = 0, len = Math.min(left.length, right.length); i < len; i++) {
    if (!Number.isFinite(left[i] ?? 0) || !Number.isFinite(right[i] ?? 0))
      return true
  }
  return false
}

const sliceSound = (sound: Sound, start: number, end: number): Sound => ({
  left: sound.left.subarray(start, end),
  right: sound.right.subarray(start, end),
})

/**
 * Equal-power crossfade two stereo buffers (`a` -> `b`) over `fadeFrames` and
 * verify finite audio, true-peak headroom, zero silence dropouts, and smooth
 * loudness continuity across the transition window.
 */
export function analyzeTransitionAudio(
  a: Sound,
  b: Sound,
  options: TransitionThresholds & {
    readonly fadeFrames: number
    readonly sampleRate?: number | undefined
  }
): TransitionAudioMetrics {
  const sr = options.sampleRate ?? CALIBRATION_SAMPLE_RATE
  const maxPeak = options.maxTruePeakDb ?? DEFAULT_MAX_PEAK
  const minLufs = options.minWindowLufs ?? DEFAULT_MIN_LUFS
  const maxJump = options.maxLoudnessJumpDb ?? DEFAULT_MAX_JUMP

  const lenA = Math.min(a.left.length, a.right.length)
  const lenB = Math.min(b.left.length, b.right.length)
  const fade = Math.max(0, Math.min(options.fadeFrames, lenA, lenB))
  const preEnd = lenA - fade
  const total = lenA + lenB - fade
  const mixL = new Float32Array(total)
  const mixR = new Float32Array(total)

  for (let i = 0; i < preEnd; i++) {
    mixL[i] = a.left[i] ?? 0
    mixR[i] = a.right[i] ?? 0
  }
  for (let i = 0; i < fade; i++) {
    const t = fade > 1 ? i / (fade - 1) : 0.5
    const gA = Math.cos(t * Math.PI * 0.5)
    const gB = Math.sin(t * Math.PI * 0.5)
    mixL[preEnd + i] = (a.left[preEnd + i] ?? 0) * gA + (b.left[i] ?? 0) * gB
    mixR[preEnd + i] = (a.right[preEnd + i] ?? 0) * gA + (b.right[i] ?? 0) * gB
  }
  for (let i = fade; i < lenB; i++) {
    mixL[preEnd + i] = b.left[i] ?? 0
    mixR[preEnd + i] = b.right[i] ?? 0
  }

  const combined: Sound = { left: mixL, right: mixR }
  const bad = hasNonFinite(mixL, mixR)
  const truePeakDb = bad
    ? Number.POSITIVE_INFINITY
    : rounded(truePeakOf(combined))
  const segA = sliceSound(combined, 0, preEnd > 0 ? preEnd : lenA)
  const segFade =
    fade > 0 ? sliceSound(combined, preEnd, preEnd + fade) : combined
  const segB = sliceSound(combined, lenB > fade ? preEnd + fade : preEnd, total)

  const loudnessA = bad ? SILENCE : measure(segA, sr).loudness
  const loudnessCrossfade = bad ? SILENCE : measure(segFade, sr).loudness
  const loudnessB = bad ? SILENCE : measure(segB, sr).loudness
  const loudnessJumpDb = bad
    ? Number.POSITIVE_INFINITY
    : rounded(
        Math.max(
          Math.abs(loudnessCrossfade - loudnessA),
          Math.abs(loudnessB - loudnessCrossfade),
          Math.abs(loudnessB - loudnessA)
        )
      )

  const blocks = bad ? [] : loudnessOverTime(combined, sr)
  const minBlockLufs =
    blocks.length > 0 ? rounded(Math.min(...blocks)) : SILENCE
  const dropoutCount = blocks.filter((v) => v < minLufs).length

  const issues: string[] = []
  if (bad) issues.push('non-finite samples (NaN/Infinity)')
  if (truePeakDb > maxPeak) {
    issues.push(`clipping: ${truePeakDb} dBTP > ${maxPeak} dBTP`)
  }
  if (blocks.length === 0 || dropoutCount > 0) {
    issues.push(
      `silence dropout: ${dropoutCount} block(s) below ${minLufs} LUFS (min ${minBlockLufs} LUFS)`
    )
  }
  if (loudnessJumpDb > maxJump) {
    issues.push(`loudness discontinuity: ${loudnessJumpDb} dB > ${maxJump} dB`)
  }

  return {
    ok: issues.length === 0,
    hasNaN: bad,
    truePeakDb,
    loudnessA,
    loudnessCrossfade,
    loudnessB,
    loudnessJumpDb,
    minBlockLufs,
    dropoutCount,
    issues,
  }
}

/**
 * Renders a real Track A -> Track B DJ handoff window offline and verifies
 * finite audio, zero clipping (`<= -0.3 dBTP`), zero silence dropouts, and
 * smooth loudness continuity across the transition.
 */
export async function scoreTransition(
  options: ScoreTransitionOptions
): Promise<TransitionScoreReport> {
  const {
    station,
    seed = 'transition-audit',
    fromTrack = 1,
    outroBars = 4,
    introBars = 4,
    fromBar = 16,
    toBar = 16,
    sampleRate = CALIBRATION_SAMPLE_RATE,
  } = options
  const crossfadeBars = Math.max(
    1,
    Math.min(options.crossfadeBars ?? 2, outroBars, introBars)
  )
  const toTrack = fromTrack + 1

  const renderA = await renderTrackWindow({
    station,
    seed,
    track: fromTrack,
    bar: fromBar,
    bars: outroBars,
    sampleRate,
    wasmBytes: options.wasmBytes,
  })
  const renderB = await renderTrackWindow({
    station,
    seed,
    track: toTrack,
    bar: toBar,
    bars: introBars,
    sampleRate,
    wasmBytes: options.wasmBytes,
  })

  const stepSecA = 60 / renderA.report.tempo / 4
  const stepSecB = 60 / renderB.report.tempo / 4
  const toFrames = (bars: number, stepSec: number, maxLen: number) =>
    Math.min(maxLen, Math.round(bars * STEPS_PER_BAR * stepSec * sampleRate))
  const framesA = toFrames(outroBars, stepSecA, renderA.mixL.length)
  const framesB = toFrames(introBars, stepSecB, renderB.mixL.length)
  const fadeFrames = toFrames(
    crossfadeBars,
    stepSecA,
    Math.min(framesA, framesB)
  )

  const metrics = analyzeTransitionAudio(
    sliceSound({ left: renderA.mixL, right: renderA.mixR }, 0, framesA),
    sliceSound({ left: renderB.mixL, right: renderB.mixR }, 0, framesB),
    {
      fadeFrames,
      sampleRate,
      maxTruePeakDb: options.maxTruePeakDb,
      minWindowLufs: options.minWindowLufs,
      maxLoudnessJumpDb: options.maxLoudnessJumpDb,
    }
  )

  return {
    ...metrics,
    station,
    seed,
    fromTrack,
    toTrack,
    crossfadeBars,
    trackA: renderA.report,
    trackB: renderB.report,
  }
}
