import {
  noteValueToSixteenths,
  parsePosition,
  positionToSixteenths,
  positionToString,
  Rng,
  sixteenthsToPosition,
  type TimeSignature,
} from '@heygrady/tone-math'
import { clampMidiNote } from '@heygrady/tone-midi'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'
import type { NoteEvent } from '../primitives/types.js'

export type ArpPattern =
  | 'up'
  | 'down'
  | 'upDown'
  | 'converge'
  | 'diverge'
  | 'random'
  | 'order'

export interface ArpTransformerProps {
  /** Arp direction/pattern */
  pattern: ArpPattern
  /** Note rate in Tone.js notation ('8n', '16n') */
  rate: string
  /** Octave range to span (default: 1) */
  octaves?: number
  /** Note length factor 0-1 (default: 0.8) */
  gate?: number
  /** Seed for deterministic random pattern */
  seed?: string
  /** Time signature for position conversion. Defaults to 4/4 via tone-math. */
  timeSignature?: TimeSignature
}

/**
 * Extract numeric pitches from chord events, sort according to pattern,
 * and optionally extend across octaves.
 */
function sortByPattern(
  chord: NoteEvent[],
  pattern: ArpPattern,
  octaves: number,
  rng: Rng
): number[] {
  const basePitches = chord
    .map((e) => e.pitch)
    .filter((p): p is number => typeof p === 'number')
    .sort((a, b) => a - b)

  if (basePitches.length === 0) return []

  // Extend across octaves
  const extended: number[] = []
  for (let oct = 0; oct < octaves; oct++) {
    for (const p of basePitches) {
      extended.push(p + oct * 12)
    }
  }

  switch (pattern) {
    case 'up':
      return extended
    case 'down':
      return [...extended].reverse()
    case 'upDown':
      return [...extended, ...extended.slice(1, -1).reverse()]
    case 'converge': {
      // Alternate from outside in: lowest, highest, 2nd lowest, 2nd highest...
      const result: number[] = []
      let lo = 0,
        hi = extended.length - 1
      while (lo <= hi) {
        result.push(extended[lo] as number)
        lo++
        if (lo <= hi) {
          result.push(extended[hi] as number)
          hi--
        }
      }
      return result
    }
    case 'diverge': {
      // Start from center outward
      const mid = Math.floor(extended.length / 2)
      const result: number[] = [extended[mid] as number]
      for (let offset = 1; offset <= mid; offset++) {
        if (mid + offset < extended.length)
          result.push(extended[mid + offset] as number)
        if (mid - offset >= 0) result.push(extended[mid - offset] as number)
      }
      return result
    }
    case 'random': {
      const shuffled = [...extended]
      // Fisher-Yates shuffle with deterministic Rng
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1))
        const tmp = shuffled[i] as number
        shuffled[i] = shuffled[j] as number
        shuffled[j] = tmp
      }
      return shuffled
    }
    case 'order':
      // Original event order, no octave extension
      return basePitches
    default:
      return extended
  }
}

/**
 * Complex transformer that converts simultaneous notes (chords) into
 * arpeggiated sequences. Groups events by time, sorts pitches according
 * to the pattern direction, then spreads them at the specified rate.
 *
 * **Priority ordering:** ArpTransformer runs at priority 200, **after**
 * Quantize (100) and Swing (120). Quantization won't "correct" the arp's
 * output timing. However, ArpTransformer changes the *timing* and *count*
 * of events (expanding a single chord into multiple sequential notes), so
 * downstream transformers like Humanize (300) and Filter (350) must handle
 * the expanded event count gracefully.
 *
 * Priority: 200 (performance band)
 */
export const ArpTransformer: Component<ArpTransformerProps> = (props) => {
  createTransformer(
    (events) => {
      const rng = new Rng(props.seed ?? 'arp')
      const timeSig = props.timeSignature
      const groups = new Map<string, NoteEvent[]>()
      for (const e of events) {
        const key = String(e.time)
        const group = groups.get(key) ?? []
        group.push(e)
        groups.set(key, group)
      }

      const rateSixteenths = noteValueToSixteenths(props.rate)
      const gate = props.gate ?? 0.8
      const arpEvents: NoteEvent[] = []

      for (const [, chord] of groups) {
        const first = chord[0]
        if (!first || chord.length <= 1) {
          arpEvents.push(...chord)
          continue
        }

        const baseSixteenths = positionToSixteenths(
          parsePosition(String(first.time)),
          timeSig
        )
        const pitches = sortByPattern(
          chord,
          props.pattern,
          props.octaves ?? 1,
          rng
        )

        for (let i = 0; i < pitches.length; i++) {
          const newPos = sixteenthsToPosition(
            baseSixteenths + i * rateSixteenths,
            timeSig
          )
          const durPos = sixteenthsToPosition(rateSixteenths * gate, timeSig)
          arpEvents.push({
            pitch: clampMidiNote(pitches[i] as number),
            time: positionToString(newPos),
            duration: positionToString(durPos),
            velocity: first.velocity,
            ...(first.meta ? { meta: first.meta } : {}),
          })
        }
      }
      return arpEvents
    },
    { priority: 200 }
  )
  return null
}
