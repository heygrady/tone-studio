import { describe, expect, test } from 'vite-plus/test'

import {
  clampMidiChannel,
  clampMidiController,
  clampMidiNote,
  clampMidiValue,
  clampMidiVelocity,
  clampPitchBend,
  isValidMidiChannel,
  isValidMidiController,
  isValidMidiNote,
  isValidMidiValue,
  isValidMidiVelocity,
  isValidNoteName,
  isValidPitchBend,
} from '../../src/index.js'

describe('validation', () => {
  describe('isValidMidiNote', () => {
    test('accepts valid notes', () => {
      expect(isValidMidiNote(60)).toBe(true)
    })

    test('rejects invalid notes', () => {
      expect(isValidMidiNote(-1)).toBe(false)
      expect(isValidMidiNote(128)).toBe(false)
      expect(isValidMidiNote(60.5)).toBe(false)
    })
  })

  describe('isValidMidiVelocity', () => {
    test('accepts valid velocities', () => {
      expect(isValidMidiVelocity(64)).toBe(true)
    })

    test('rejects invalid velocities', () => {
      expect(isValidMidiVelocity(-1)).toBe(false)
      expect(isValidMidiVelocity(128)).toBe(false)
    })
  })

  describe('isValidMidiValue', () => {
    test('accepts valid values', () => {
      expect(isValidMidiValue(64)).toBe(true)
    })

    test('rejects invalid values', () => {
      expect(isValidMidiValue(-1)).toBe(false)
      expect(isValidMidiValue(128)).toBe(false)
    })
  })

  describe('isValidMidiChannel', () => {
    test('accepts valid channels', () => {
      expect(isValidMidiChannel(9)).toBe(true)
    })

    test('rejects invalid channels', () => {
      expect(isValidMidiChannel(-1)).toBe(false)
      expect(isValidMidiChannel(16)).toBe(false)
    })
  })

  describe('isValidMidiController', () => {
    test('accepts valid controllers', () => {
      expect(isValidMidiController(1)).toBe(true)
    })

    test('rejects invalid controllers', () => {
      expect(isValidMidiController(-1)).toBe(false)
      expect(isValidMidiController(128)).toBe(false)
    })
  })

  describe('isValidNoteName', () => {
    test('accepts valid note names', () => {
      expect(isValidNoteName('C4')).toBe(true)
      expect(isValidNoteName('C#4')).toBe(true)
      expect(isValidNoteName('C-1')).toBe(true)
    })

    test('rejects invalid note names', () => {
      expect(isValidNoteName('X4')).toBe(false)
      expect(isValidNoteName('C')).toBe(false)
    })

    test('rejects out-of-range octaves', () => {
      expect(isValidNoteName('C-2')).toBe(false)
      expect(isValidNoteName('C10')).toBe(false)
    })
  })

  describe('isValidPitchBend', () => {
    test('accepts valid pitch bend values', () => {
      expect(isValidPitchBend(0)).toBe(true)
      expect(isValidPitchBend(-8192)).toBe(true)
      expect(isValidPitchBend(8191)).toBe(true)
    })

    test('rejects invalid pitch bend values', () => {
      expect(isValidPitchBend(-8193)).toBe(false)
      expect(isValidPitchBend(8192)).toBe(false)
    })
  })

  describe('clampMidiNote', () => {
    test('clamps to valid range', () => {
      expect(clampMidiNote(-10)).toBe(0)
      expect(clampMidiNote(150)).toBe(127)
      expect(clampMidiNote(60)).toBe(60)
    })

    test('rounds to integer', () => {
      expect(clampMidiNote(60.7)).toBe(61)
      expect(clampMidiNote(60.3)).toBe(60)
    })
  })

  describe('clampMidiVelocity', () => {
    test('clamps to valid range', () => {
      expect(clampMidiVelocity(-5)).toBe(0)
      expect(clampMidiVelocity(200)).toBe(127)
      expect(clampMidiVelocity(64)).toBe(64)
    })
  })

  describe('clampMidiValue', () => {
    test('clamps to valid range', () => {
      expect(clampMidiValue(-1)).toBe(0)
      expect(clampMidiValue(128)).toBe(127)
      expect(clampMidiValue(64)).toBe(64)
    })
  })

  describe('clampMidiChannel', () => {
    test('clamps to valid range', () => {
      expect(clampMidiChannel(-1)).toBe(0)
      expect(clampMidiChannel(20)).toBe(15)
      expect(clampMidiChannel(9)).toBe(9)
    })
  })

  describe('clampMidiController', () => {
    test('clamps to valid range', () => {
      expect(clampMidiController(-1)).toBe(0)
      expect(clampMidiController(200)).toBe(127)
      expect(clampMidiController(1)).toBe(1)
    })
  })

  describe('clampPitchBend', () => {
    test('clamps to valid range', () => {
      expect(clampPitchBend(-10000)).toBe(-8192)
      expect(clampPitchBend(10000)).toBe(8191)
      expect(clampPitchBend(0)).toBe(0)
    })

    test('rounds to integer', () => {
      expect(clampPitchBend(100.7)).toBe(101)
      expect(clampPitchBend(-100.7)).toBe(-101)
    })
  })
})
