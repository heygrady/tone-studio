import { describe, expect, it } from 'vite-plus/test'
import {
  type Clip,
  type ClipNote,
  METER_3_4,
  METER_4_4,
  METER_5_4,
  METER_6_8,
  METER_7_8,
  METERS,
  PARTS,
  type RoleId,
  STANDARD_PARTS,
  STEPS_PER_BAR,
} from '../src/index.js'

describe('MeterSpec, RoleId, and MIDI 2.0 ClipNote contracts', () => {
  it('exports all 5 built-in meters with consistent bar & beat grids', () => {
    expect(STEPS_PER_BAR).toBe(16)
    expect(METER_4_4).toEqual({
      numerator: 4,
      denominator: 4,
      stepsPerBar: 16,
      beatsPerBar: 4,
      accentSteps: [0, 8],
      swingSubdivision: '16n',
    })
    expect(METER_3_4.stepsPerBar).toBe(12)
    expect(METER_3_4.beatsPerBar).toBe(3)
    expect(METER_6_8.stepsPerBar).toBe(12)
    expect(METER_6_8.beatsPerBar).toBe(2)
    expect(METER_6_8.swingSubdivision).toBe('8t')
    expect(METER_5_4.stepsPerBar).toBe(20)
    expect(METER_5_4.beatsPerBar).toBe(5)
    expect(METER_7_8.stepsPerBar).toBe(14)
    expect(METER_7_8.beatsPerBar).toBe(7)
    expect(Object.keys(METERS)).toEqual(['4/4', '3/4', '6/8', '5/4', '7/8'])
  })

  it('preserves STANDARD_PARTS alongside PARTS and open RoleId', () => {
    expect(STANDARD_PARTS).toBe(PARTS)
    const customRole: RoleId = 'rhythm-guitar'
    expect(customRole).toBe('rhythm-guitar')
  })

  it('supports optional meter on Clip and MIDI 2.0 attributes on ClipNote', () => {
    const note: ClipNote = {
      step: 0,
      length: 4,
      note: 64,
      loudness: 96,
      pitchBend: 0.5,
      expression: 0.82,
      sustain: true,
    }
    const clip: Clip = {
      part: 'lead',
      bars: 2,
      meter: METER_6_8,
      notes: [note],
    }
    expect(clip.meter?.stepsPerBar).toBe(12)
    expect(clip.notes[0]?.pitchBend).toBe(0.5)
    expect(clip.notes[0]?.expression).toBe(0.82)
    expect(clip.notes[0]?.sustain).toBe(true)
  })
})
