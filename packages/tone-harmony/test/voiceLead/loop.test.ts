import { describe, expect, it } from 'vite-plus/test'
import {
  buildTriad,
  generateInversionsMidi,
  voiceLeadingDistanceMidi,
  voiceLeadLoopMidi,
  voicingsInRange,
} from '../../src'

/** How far the voices move in one round, with the way back to the first chord. */
function movement(voicings: number[][]): number {
  return voicings.reduce(
    (sum, voicing, i) =>
      sum +
      voiceLeadingDistanceMidi(
        voicing,
        voicings[(i + 1) % voicings.length] ?? []
      ),
    0
  )
}

describe('voiceLeadLoopMidi', () => {
  const progression = [
    buildTriad(57, 'minor'),
    buildTriad(53, 'major'),
    buildTriad(60, 'major'),
    buildTriad(55, 'major'),
  ]
  const options = progression.map((chord) =>
    generateInversionsMidi(chord, 3, 5)
  )

  it('finds the smallest movement for a whole loop', () => {
    const result = voiceLeadLoopMidi(options)

    let smallest = Number.POSITIVE_INFINITY
    for (const a of options[0] ?? []) {
      for (const b of options[1] ?? []) {
        for (const c of options[2] ?? []) {
          for (const d of options[3] ?? []) {
            smallest = Math.min(smallest, movement([a, b, c, d]))
          }
        }
      }
    }
    expect(movement(result)).toBe(smallest)
  })

  it('keeps the notes of each chord', () => {
    const classes = (notes: number[]) =>
      [...new Set(notes.map((note) => note % 12))].sort((a, b) => a - b)
    expect(voiceLeadLoopMidi(options).map(classes)).toEqual(
      progression.map(classes)
    )
  })

  it('stays where the cost is low', () => {
    const middle = (voicing: number[]) =>
      Math.abs(voicing.reduce((sum, note) => sum + note, 0) / 3 - 74)
    for (const voicing of voiceLeadLoopMidi(options, middle)) {
      expect(middle(voicing)).toBeLessThan(5)
    }
  })

  it('has nothing to do without chords, and says when a chord cannot be played', () => {
    expect(voiceLeadLoopMidi([])).toEqual([])
    expect(() => voiceLeadLoopMidi([[[60]], []])).toThrow('no voicing')
  })
})

describe('voicingsInRange', () => {
  it('finds every way to play a chord', () => {
    expect(voicingsInRange([0, 4, 7], 60, 72, 3)).toEqual([
      [60, 64, 67],
      [64, 67, 72],
    ])
  })

  it('doubles notes when there are more voices than notes', () => {
    expect(voicingsInRange([0, 4, 7], 60, 72, 4)).toEqual([[60, 64, 67, 72]])
  })

  it('finds nothing when a note would be missing', () => {
    expect(voicingsInRange([0, 4, 7], 60, 72, 2)).toEqual([])
  })
})
