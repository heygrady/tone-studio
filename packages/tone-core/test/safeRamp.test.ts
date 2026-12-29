import { describe, expect, it, vi } from 'vite-plus/test'
import { safeRamp } from '../src/nodes/safeRamp.js'

describe('safeRamp', () => {
  it('ignores non-finite numeric values without touching the signal', () => {
    const signal = {
      cancelAndHoldAtTime: vi.fn().mockReturnThis(),
      cancelScheduledValues: vi.fn().mockReturnThis(),
      setValueAtTime: vi.fn().mockReturnThis(),
      rampTo: vi.fn().mockReturnThis(),
    }

    safeRamp(signal, Number.NaN, 0.05, 1)
    safeRamp(signal, Number.POSITIVE_INFINITY, 0.05, 1)

    expect(signal.cancelAndHoldAtTime).not.toHaveBeenCalled()
    expect(signal.rampTo).not.toHaveBeenCalled()
    expect(signal.setValueAtTime).not.toHaveBeenCalled()

    // -Infinity is valid in Tone.js (dB silence / mute).
    safeRamp(signal, Number.NEGATIVE_INFINITY, 0.05, 1)
    expect(signal.rampTo).toHaveBeenCalledWith(
      Number.NEGATIVE_INFINITY,
      0.05,
      1
    )
  })

  it('uses setValueAtTime instead of zero-duration rampTo when rampTime is 0', () => {
    const signal = {
      cancelAndHoldAtTime: vi.fn().mockReturnThis(),
      cancelScheduledValues: vi.fn().mockReturnThis(),
      setValueAtTime: vi.fn().mockReturnThis(),
      rampTo: vi.fn().mockReturnThis(),
    }

    safeRamp(signal, -3, 0, 2)

    expect(signal.cancelScheduledValues).toHaveBeenCalledWith(2)
    expect(signal.setValueAtTime).toHaveBeenCalledWith(-3, 2)
    expect(signal.cancelAndHoldAtTime).not.toHaveBeenCalled()
    expect(signal.rampTo).not.toHaveBeenCalled()
  })

  it('falls back to cancelScheduledValues if Tone.js cancelAndHoldAtTime throws RangeError(NaN)', () => {
    const signal = {
      cancelAndHoldAtTime: vi.fn(() => {
        throw new RangeError(
          'Value must be within [-Infinity, 3.4028234663852886e+38], got: NaN'
        )
      }),
      cancelScheduledValues: vi.fn().mockReturnThis(),
      setValueAtTime: vi.fn().mockReturnThis(),
      rampTo: vi.fn().mockReturnThis(),
    }

    expect(() => safeRamp(signal, 1.5, 0.05, 4)).not.toThrow()
    expect(signal.cancelAndHoldAtTime).toHaveBeenCalledWith(4)
    expect(signal.cancelScheduledValues).toHaveBeenCalledWith(4)
    expect(signal.rampTo).toHaveBeenCalledWith(1.5, 0.05, 4)
  })

  it('uses linearRampTo instead of exponential rampTo for raw decibel signals (convert: false)', () => {
    const signal = {
      units: 'decibels',
      convert: false,
      cancelAndHoldAtTime: vi.fn().mockReturnThis(),
      cancelScheduledValues: vi.fn().mockReturnThis(),
      setValueAtTime: vi.fn().mockReturnThis(),
      linearRampTo: vi.fn().mockReturnThis(),
      rampTo: vi.fn().mockReturnThis(),
    }

    safeRamp(signal, -1.5, 0.05, 2)

    expect(signal.linearRampTo).toHaveBeenCalledWith(-1.5, 0.05, 2)
    expect(signal.rampTo).not.toHaveBeenCalled()
  })

  it('jumps directly via setValueAtTime when AudioContext is suspended', () => {
    const signal = {
      context: { isOffline: false, state: 'suspended' },
      cancelAndHoldAtTime: vi.fn().mockReturnThis(),
      cancelScheduledValues: vi.fn().mockReturnThis(),
      setValueAtTime: vi.fn().mockReturnThis(),
      rampTo: vi.fn().mockReturnThis(),
    }

    safeRamp(signal, -1.5, 0.05)

    expect(signal.cancelScheduledValues).toHaveBeenCalledWith(0)
    expect(signal.setValueAtTime).toHaveBeenCalledWith(-1.5, 0)
    expect(signal.cancelAndHoldAtTime).not.toHaveBeenCalled()
    expect(signal.rampTo).not.toHaveBeenCalled()
  })
})
