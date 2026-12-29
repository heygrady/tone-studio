import { describe, expect, it } from 'vite-plus/test'
import {
  classifyHarmonicRelation,
  formatCamelot,
  KEY_CAMELOT,
} from '../src/camelot.js'

describe('Camelot modal key signatures', () => {
  it('maps dorian, phrygian, and lydian modes to their true key-signature slots', () => {
    expect(KEY_CAMELOT['D dorian']).toEqual({ hour: 8, letter: 'A' })
    expect(KEY_CAMELOT['A dorian']).toEqual({ hour: 9, letter: 'A' })
    expect(KEY_CAMELOT['E dorian']).toEqual({ hour: 10, letter: 'A' })
    expect(KEY_CAMELOT['G dorian']).toEqual({ hour: 7, letter: 'A' })
    expect(KEY_CAMELOT['C dorian']).toEqual({ hour: 6, letter: 'A' })
    expect(KEY_CAMELOT['F dorian']).toEqual({ hour: 5, letter: 'A' })
    expect(KEY_CAMELOT['E phrygian']).toEqual({ hour: 8, letter: 'A' })
    expect(KEY_CAMELOT['A phrygian']).toEqual({ hour: 7, letter: 'A' })
    expect(KEY_CAMELOT['F lydian']).toEqual({ hour: 8, letter: 'B' })
    expect(KEY_CAMELOT['C lydian']).toEqual({ hour: 9, letter: 'B' })
    expect(KEY_CAMELOT['G lydian']).toEqual({ hour: 10, letter: 'B' })
    expect(
      formatCamelot(KEY_CAMELOT['D dorian'] ?? { hour: 0, letter: 'A' })
    ).toBe('8A')
    expect(
      formatCamelot(KEY_CAMELOT['F lydian'] ?? { hour: 0, letter: 'B' })
    ).toBe('8B')
  })

  it('classifies shared-key-signature transitions smoothly', () => {
    expect(classifyHarmonicRelation('D dorian', 'C major')).toBe(
      'Relative Major'
    )
    expect(classifyHarmonicRelation('F lydian', 'A minor')).toBe(
      'Relative Minor'
    )
    expect(classifyHarmonicRelation('A minor', 'A dorian')).toBe('+5th Lift')
  })
})
