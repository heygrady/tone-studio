import { describe, expect, it } from 'vite-plus/test'
import { dropThree, dropTwo, invertDown, invertUp } from '../../../src/chords'

describe('chords/voicings/drop', () => {
  describe('dropTwo', () => {
    it('drops second highest note an octave', () => {
      // [60, 64, 67, 72] -> second highest is 67
      // Drop 67 by 12 -> 55
      // Result sorted: [55, 60, 64, 72]
      const result = dropTwo([60, 64, 67, 72])
      expect(result).toEqual([55, 60, 64, 72])
    })

    it('handles 3-note voicing', () => {
      // [60, 64, 67] -> second highest is 64
      // Drop 64 by 12 -> 52
      // Result sorted: [52, 60, 67]
      const result = dropTwo([60, 64, 67])
      expect(result).toEqual([52, 60, 67])
    })

    it('handles unsorted input', () => {
      const result = dropTwo([72, 60, 67, 64])
      expect(result).toEqual([55, 60, 64, 72])
    })

    it('returns unchanged for single note', () => {
      expect(dropTwo([60])).toEqual([60])
    })
  })

  describe('dropThree', () => {
    it('drops third highest note an octave', () => {
      // [60, 64, 67, 72] -> third highest is 64
      // Drop 64 by 12 -> 52
      // Result sorted: [52, 60, 67, 72]
      const result = dropThree([60, 64, 67, 72])
      expect(result).toEqual([52, 60, 67, 72])
    })

    it('handles 3-note voicing', () => {
      // [60, 64, 67] -> third highest is 60
      // Drop 60 by 12 -> 48
      // Result sorted: [48, 64, 67]
      const result = dropThree([60, 64, 67])
      expect(result).toEqual([48, 64, 67])
    })

    it('returns unchanged for 2-note voicing', () => {
      expect(dropThree([60, 67])).toEqual([60, 67])
    })
  })

  describe('invertUp', () => {
    it('moves bass up an octave', () => {
      const result = invertUp([60, 64, 67])
      expect(result).toEqual([64, 67, 72])
    })

    it('handles unsorted input', () => {
      const result = invertUp([67, 60, 64])
      expect(result).toEqual([64, 67, 72])
    })

    it('returns unchanged for single note', () => {
      expect(invertUp([60])).toEqual([60])
    })

    it('returns unchanged for empty voicing', () => {
      expect(invertUp([])).toEqual([])
    })

    it('works with 7th chords', () => {
      // Cmaj7 root position -> first inversion
      const result = invertUp([60, 64, 67, 71])
      expect(result).toEqual([64, 67, 71, 72])
    })
  })

  describe('invertDown', () => {
    it('moves top down an octave', () => {
      const result = invertDown([60, 64, 67])
      expect(result).toEqual([55, 60, 64])
    })

    it('handles unsorted input', () => {
      const result = invertDown([67, 60, 64])
      expect(result).toEqual([55, 60, 64])
    })

    it('returns unchanged for single note', () => {
      expect(invertDown([60])).toEqual([60])
    })

    it('returns unchanged for empty voicing', () => {
      expect(invertDown([])).toEqual([])
    })

    it('works with 7th chords', () => {
      // Cmaj7 root position -> move B down
      const result = invertDown([60, 64, 67, 71])
      expect(result).toEqual([59, 60, 64, 67])
    })
  })
})
