import type { TimeSignature } from '@heygrady/tone-math'

/**
 * Parse a Tone.js position string into bar number.
 * @param position - Position string (e.g., "4:2:3")
 * @returns Bar number (0-indexed)
 */
export function parseBarFromPosition(position: string): number {
  if (!position || position === '0:0:0') return 0
  const parts = position.split(':')
  const barPart = parts[0]
  if (!barPart) return 0
  const match = barPart.match(/^(\d+)/)
  return match?.[1] ? Number.parseInt(match[1], 10) : 0
}

/**
 * Parse a Tone.js position string into beat within bar.
 * @param position - Position string (e.g., "4:2:3")
 * @returns Beat number within bar (0-indexed)
 */
export function parseBeatFromPosition(position: string): number {
  if (!position || position === '0:0:0') return 0
  const parts = position.split(':')
  if (parts.length < 2) return 0
  const beatPart = parts[1]
  if (!beatPart) return 0
  const match = beatPart.match(/^(\d+)/)
  return match?.[1] ? Number.parseInt(match[1], 10) : 0
}

/**
 * Parse a fractional bar position from a Tone.js position string.
 * @param position - Position string (e.g., "4:2:3")
 * @param ts - Time signature (defaults to 4/4)
 * @returns Fractional bar number
 */
export function parseFractionalBarFromPosition(
  position: string,
  ts: TimeSignature = { numerator: 4, denominator: 4 }
): number {
  if (!position || position === '0:0:0') return 0
  const parts = position.split(':')

  const bars = Number.parseInt(parts[0] ?? '0', 10) || 0
  const beats = Number.parseInt(parts[1] ?? '0', 10) || 0
  const sixteenths = Number.parseFloat(parts[2] ?? '0') || 0

  const beatsPerBar = ts.numerator
  const sixteenthsPerBeat = 16 / ts.denominator
  const sixteenthsPerBar = beatsPerBar * sixteenthsPerBeat

  const totalSixteenths = beats * sixteenthsPerBeat + sixteenths
  return bars + totalSixteenths / sixteenthsPerBar
}

/**
 * Convert a bar number to a Tone.js position string.
 * @param bar - Bar number (can be fractional)
 * @param ts - Time signature (defaults to 4/4)
 * @returns Position string
 */
export function barToPosition(
  bar: number,
  ts: TimeSignature = { numerator: 4, denominator: 4 }
): string {
  const beatsPerBar = ts.numerator
  const sixteenthsPerBeat = 16 / ts.denominator

  const bars = Math.floor(bar)
  const fractionalBar = bar - bars

  const totalBeats = fractionalBar * beatsPerBar
  const beats = Math.floor(totalBeats)
  const sixteenths = Math.round((totalBeats - beats) * sixteenthsPerBeat)

  return `${bars}:${beats}:${sixteenths}`
}
