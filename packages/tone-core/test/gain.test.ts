import { describe, expect, it } from 'vite-plus/test'
import {
  measureBufferPeakDb,
  measureBufferRmsDb,
  NOMINAL_RMS_DBFS,
  normalizeBufferToRms,
  velocityToGain,
} from '../src/index.js'

describe('studio gain-staging contract', () => {
  it('defines NOMINAL_RMS_DBFS at -18 dBFS', () => {
    expect(NOMINAL_RMS_DBFS).toBe(-18)
  })

  it('normalizes MIDI velocity strictly by / 127 across all curves', () => {
    // Boundary & invalid inputs
    expect(velocityToGain(0)).toBe(0)
    expect(velocityToGain(-20)).toBe(0)
    expect(velocityToGain(Number.NaN)).toBe(0)
    expect(velocityToGain(127)).toBe(1)
    expect(velocityToGain(200)).toBe(1)

    // Melodic (exponent 1.0)
    expect(velocityToGain(63.5, 'melodic')).toBeCloseTo(0.5, 6)
    expect(velocityToGain(100)).toBeCloseTo(100 / 127, 6)

    // Percussive (exponent 1.6)
    expect(velocityToGain(100, 'percussive')).toBeCloseTo((100 / 127) ** 1.6, 6)

    // FX (exponent 1.4)
    expect(velocityToGain(110, 'fx')).toBeCloseTo((110 / 127) ** 1.4, 6)
    expect(velocityToGain(110, 'fx')).toBeLessThan(1)
  })

  it('measures peak and full-buffer / active-window RMS in dBFS', () => {
    expect(measureBufferPeakDb(new Float32Array(0))).toBe(
      Number.NEGATIVE_INFINITY
    )
    expect(measureBufferRmsDb(new Float32Array(128))).toBe(
      Number.NEGATIVE_INFINITY
    )

    // Full-scale sine wave: peak = 0 dBFS, RMS = -3.01 dBFS
    const rate = 44_100
    const sine = new Float32Array(rate)
    for (let i = 0; i < rate; i++) {
      sine[i] = Math.sin((2 * Math.PI * 440 * i) / rate)
    }
    expect(measureBufferPeakDb(sine)).toBeCloseTo(0, 2)
    expect(measureBufferRmsDb(sine)).toBeCloseTo(-3.01, 1)

    // Burst in last 0.1s of a 1s buffer: active-window RMS >> full-buffer RMS
    const burst = new Float32Array(rate)
    for (let i = Math.round(rate * 0.9); i < rate; i++) {
      burst[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate)
    }
    const fullDb = measureBufferRmsDb(burst)
    const activeDb = measureBufferRmsDb(burst, Math.round(rate * 0.1))
    expect(activeDb).toBeCloseTo(-9.03, 1)
    expect(activeDb - fullDb).toBeGreaterThan(9)
  })

  it('normalizes buffers to target RMS with soft-clip safety ceiling without mutating input', () => {
    // Low-level sine normalized to -18 dBFS stays linear and exact
    const rate = 44_100
    const quiet = new Float32Array(rate)
    for (let i = 0; i < rate; i++) {
      quiet[i] = 0.01 * Math.sin((2 * Math.PI * 220 * i) / rate)
    }
    const snapshot = quiet[100]
    const norm = normalizeBufferToRms(quiet, NOMINAL_RMS_DBFS)
    expect(quiet[100]).toBe(snapshot)
    expect(measureBufferRmsDb(norm)).toBeCloseTo(NOMINAL_RMS_DBFS, 1)
    expect(measureBufferPeakDb(norm)).toBeLessThanOrEqual(-1)

    // High-crest spike buffer hits target RMS while obeying -1 dBFS ceiling via softClip
    const spiky = new Float32Array(4096)
    for (let i = 0; i < spiky.length; i++) {
      spiky[i] = (i % 64 === 0 ? 1.0 : 0.04) * (i % 2 === 0 ? 1 : -1)
    }
    const softNorm = normalizeBufferToRms(spiky, -12, {
      ceilingDb: -1,
      softClip: true,
    })
    expect(measureBufferPeakDb(softNorm)).toBeLessThanOrEqual(-0.99)
    expect(measureBufferRmsDb(softNorm)).toBeGreaterThan(-15)

    // With softClip: false, strictly peak-limits without distortion
    const linearNorm = normalizeBufferToRms(spiky, -12, {
      ceilingDb: -1,
      softClip: false,
    })
    expect(measureBufferPeakDb(linearNorm)).toBeCloseTo(-1, 1)

    // Silent buffer returns silent buffer
    const silent = normalizeBufferToRms(new Float32Array(256), -18)
    expect(measureBufferPeakDb(silent)).toBe(Number.NEGATIVE_INFINITY)
  })
})
