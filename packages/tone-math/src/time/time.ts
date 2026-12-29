import type { MusicalPosition, TimeSignature } from './types.js'

/** Minimal structural meter grid compatible with `@heygrady/tone-midi`'s `MeterSpec`. */
export interface MeterGrid {
  readonly stepsPerBar: number
  readonly beatsPerBar: number
}

/**
 * Default time signature (4/4 common time).
 */
export const DEFAULT_TIME_SIGNATURE: TimeSignature = {
  numerator: 4,
  denominator: 4,
}

/**
 * Get sixteenths per beat based on time signature denominator.
 *
 * @example
 * ```ts
 * getSixteenthsPerBeat({ numerator: 4, denominator: 4 }) // 4 (quarter note = 4 sixteenths)
 * getSixteenthsPerBeat({ numerator: 6, denominator: 8 }) // 2 (eighth note = 2 sixteenths)
 * ```
 */
export function getSixteenthsPerBeat(timeSignature: TimeSignature): number {
  return 16 / timeSignature.denominator
}

/**
 * Get sixteenths per bar based on time signature.
 *
 * @example
 * ```ts
 * getSixteenthsPerBar({ numerator: 4, denominator: 4 }) // 16 (4 beats * 4 sixteenths)
 * getSixteenthsPerBar({ numerator: 3, denominator: 4 }) // 12 (3 beats * 4 sixteenths)
 * getSixteenthsPerBar({ numerator: 6, denominator: 8 }) // 12 (6 beats * 2 sixteenths)
 * ```
 */
export function getSixteenthsPerBar(timeSignature: TimeSignature): number {
  return timeSignature.numerator * getSixteenthsPerBeat(timeSignature)
}

/**
 * Convert musical position to total sixteenths.
 */
export function positionToSixteenths(
  position: MusicalPosition,
  timeSignature: TimeSignature = DEFAULT_TIME_SIGNATURE
): number {
  const sixteenthsPerBeat = getSixteenthsPerBeat(timeSignature)
  const sixteenthsPerBar = getSixteenthsPerBar(timeSignature)

  return (
    position.bar * sixteenthsPerBar +
    position.beat * sixteenthsPerBeat +
    position.sixteenth
  )
}

/**
 * Convert total sixteenths to musical position.
 */
export function sixteenthsToPosition(
  sixteenths: number,
  timeSignature: TimeSignature = DEFAULT_TIME_SIGNATURE
): MusicalPosition {
  const sixteenthsPerBeat = getSixteenthsPerBeat(timeSignature)
  const sixteenthsPerBar = getSixteenthsPerBar(timeSignature)

  const bar = Math.floor(sixteenths / sixteenthsPerBar)
  const remainderAfterBars = sixteenths % sixteenthsPerBar
  const beat = Math.floor(remainderAfterBars / sixteenthsPerBeat)
  const sixteenth = remainderAfterBars % sixteenthsPerBeat

  return { bar, beat, sixteenth }
}

/**
 * Convert beats to seconds.
 */
export function beatsToSeconds(beats: number, bpm: number): number {
  return (60 / bpm) * beats
}

/**
 * Convert sixteenths to seconds.
 *
 * Uses the time signature's beat unit to determine the sixteenths-per-beat ratio.
 * BPM is interpreted as "time-signature beats per minute":
 * - In 4/4: BPM = quarter notes per minute (1 beat = 4 sixteenths)
 * - In 6/8: BPM = eighth notes per minute (1 beat = 2 sixteenths)
 */
export function sixteenthsToSeconds(
  sixteenths: number,
  bpm: number,
  timeSignature: TimeSignature = DEFAULT_TIME_SIGNATURE
): number {
  const beats = sixteenths / getSixteenthsPerBeat(timeSignature)
  return beatsToSeconds(beats, bpm)
}

/**
 * Convert musical position to beats.
 *
 * Returns beats in the time signature's beat unit:
 * - In 4/4: beats are quarter notes (4 sixteenths each)
 * - In 6/8: beats are eighth notes (2 sixteenths each)
 */
export function positionToBeats(
  position: MusicalPosition,
  timeSignature: TimeSignature = DEFAULT_TIME_SIGNATURE
): number {
  const sixteenths = positionToSixteenths(position, timeSignature)
  return sixteenths / getSixteenthsPerBeat(timeSignature)
}

/**
 * Convert musical position to seconds.
 */
export function positionToSeconds(
  position: MusicalPosition,
  bpm: number,
  timeSignature: TimeSignature = DEFAULT_TIME_SIGNATURE
): number {
  const beats = positionToBeats(position, timeSignature)
  return beatsToSeconds(beats, bpm)
}

/**
 * Parse Tone.js BarsBeatsSixteenths string to musical position.
 *
 * Format: "bar:beat:sixteenth" (e.g., "0:0:0", "4:2:3")
 */
export function parsePosition(bbs: string): MusicalPosition {
  const match = bbs.match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?):?(\d+(?:\.\d+)?)?$/)

  if (!match) {
    throw new Error(`Invalid BarsBeatsSixteenths format: "${bbs}"`)
  }

  const barStr = match[1] ?? '0'
  const beatStr = match[2] ?? '0'
  const sixteenthStr = match[3]

  return {
    bar: Number.parseFloat(barStr),
    beat: Number.parseFloat(beatStr),
    sixteenth: sixteenthStr ? Number.parseFloat(sixteenthStr) : 0,
  }
}

/**
 * Convert musical position to Tone.js BarsBeatsSixteenths string.
 */
export function positionToString(position: MusicalPosition): string {
  return `${position.bar}:${position.beat}:${position.sixteenth}`
}

/**
 * Note value durations in sixteenths.
 *
 * Maps Tone.js note value notation to sixteenth note counts.
 * A whole note equals 16 sixteenths (standard subdivision, time-signature-independent).
 */
const NOTE_VALUE_SIXTEENTHS: Record<string, number> = {
  // Standard
  '1n': 16,
  '2n': 8,
  '4n': 4,
  '8n': 2,
  '16n': 1,
  '32n': 0.5,
  // Dotted
  '1n.': 24,
  '2n.': 12,
  '4n.': 6,
  '8n.': 3,
  '16n.': 1.5,
  // Triplets
  '2t': 16 / 3,
  '4t': 8 / 3,
  '8t': 4 / 3,
  '16t': 2 / 3,
}

/**
 * Convert a Tone.js note value string to sixteenth-note count.
 *
 * @param noteValue - Note value string (e.g., '4n', '8n', '16n', '8t', '4n.')
 * @returns Duration in sixteenth notes
 * @throws Error if the note value is not recognized
 *
 * @example
 * ```ts
 * noteValueToSixteenths('4n')  // 4 (quarter note)
 * noteValueToSixteenths('8n')  // 2 (eighth note)
 * noteValueToSixteenths('8t')  // 1.333... (eighth triplet)
 * noteValueToSixteenths('4n.') // 6 (dotted quarter)
 * ```
 */
export function noteValueToSixteenths(noteValue: string): number {
  const result = NOTE_VALUE_SIXTEENTHS[noteValue]
  if (result === undefined) {
    throw new Error(`Unknown note value: "${noteValue}"`)
  }
  return result
}

/**
 * Convert a Tone.js BBS time string to an integer step position.
 *
 * Defaults to 4/4 time (16 sixteenth-note steps per bar, 4 steps per beat)
 * when `meter` is omitted.
 *
 * @example
 * ```ts
 * bbsStringToStep("0:0:0")  // 0
 * bbsStringToStep("1:0:0")  // 16
 * bbsStringToStep("4:2:3")  // 75
 * ```
 */
export function bbsStringToStep(bbs: string, meter?: MeterGrid): number {
  const parts = bbs.split(':')
  const bar = Number(parts[0])
  const beat = Number(parts[1])
  const sixteenth = Number(parts[2])
  const stepsPerBar = meter?.stepsPerBar ?? 16
  const stepsPerBeat = meter ? meter.stepsPerBar / meter.beatsPerBar : 4
  return bar * stepsPerBar + beat * stepsPerBeat + sixteenth
}

/**
 * Convert an integer step position to a Tone.js BBS time string.
 *
 * Defaults to 4/4 time (16 sixteenth-note steps per bar, 4 steps per beat)
 * when `meter` is omitted. Inverse of `bbsStringToStep` — round-trip safe.
 *
 * @example
 * ```ts
 * stepToBbsString(0)   // "0:0:0"
 * stepToBbsString(16)  // "1:0:0"
 * stepToBbsString(75)  // "4:2:3"
 * ```
 */
export function stepToBbsString(step: number, meter?: MeterGrid): string {
  const stepsPerBar = meter?.stepsPerBar ?? 16
  const stepsPerBeat = meter ? meter.stepsPerBar / meter.beatsPerBar : 4
  const bar = Math.floor(step / stepsPerBar)
  const remainder = step - bar * stepsPerBar
  const beat = Math.floor(remainder / stepsPerBeat)
  const sixteenth = remainder - beat * stepsPerBeat
  return `${bar}:${beat}:${sixteenth}`
}

/**
 * Offset a Tone.js BBS time string by a number of bars.
 *
 * Used by EventStore to convert clip-local BBS ("0:2:3") to
 * song-global BBS ("10:2:3") by adding a bar offset.
 *
 * @example
 * ```ts
 * offsetBbs("0:2:3", 10)  // "10:2:3"
 * offsetBbs("1:0:0", 4)   // "5:0:0"
 * ```
 */
export function offsetBbs(bbs: string, barOffset: number): string {
  const colonIdx = bbs.indexOf(':')
  const bar = Number(bbs.substring(0, colonIdx))
  return `${bar + barOffset}${bbs.substring(colonIdx)}`
}
