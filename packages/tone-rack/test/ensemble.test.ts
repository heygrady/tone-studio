import { renderChannels } from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { peak, rms } from '../../../test/levels.ts'
import {
  createEnsemble,
  DEFAULT_WEB_AUDIO_BUDGET,
  ENSEMBLE_PRESETS,
  resolveVoiceBudget,
} from '../src/index.js'

describe('resolveVoiceBudget', () => {
  it('preserves intents that fit within the default Web Audio budget', () => {
    expect(resolveVoiceBudget({ voices: 4, copies: 2 })).toEqual({
      voices: 4,
      copies: 2,
      totalOscillators: 8,
      clamped: false,
    })
  })

  it('clamps extreme "1 million oscillators" intent and enables juno ensemble fallback', () => {
    const resolved = resolveVoiceBudget(
      { voices: 16, copies: 1_000_000 },
      DEFAULT_WEB_AUDIO_BUDGET
    )
    expect(resolved.clamped).toBe(true)
    expect(resolved.copies).toBeLessThanOrEqual(
      DEFAULT_WEB_AUDIO_BUDGET.maxOscillatorsPerVoice
    )
    expect(resolved.totalOscillators).toBeLessThanOrEqual(
      DEFAULT_WEB_AUDIO_BUDGET.maxTotalOscillators
    )
    expect(resolved.ensemble).toBe('juno')
  })

  it('preserves explicit solina ensemble even when clamping unison', () => {
    const resolved = resolveVoiceBudget({
      voices: 16,
      copies: 7,
      ensemble: 'solina',
    })
    expect(resolved.clamped).toBe(true)
    expect(resolved.ensemble).toBe('solina')
    expect(resolved.totalOscillators).toBeLessThanOrEqual(
      DEFAULT_WEB_AUDIO_BUDGET.maxTotalOscillators
    )
  })

  it('sanitizes invalid or non-finite values safely', () => {
    const resolved = resolveVoiceBudget({
      voices: Number.NaN,
      copies: Number.POSITIVE_INFINITY,
    })
    expect(resolved.voices).toBe(1)
    expect(resolved.copies).toBe(1)
    expect(Number.isFinite(resolved.totalOscillators)).toBe(true)
  })
})

describe('createEnsemble', () => {
  it('renders wide stereo non-silent NaN-free audio for juno and solina modes', async () => {
    for (const mode of ['juno', 'solina'] as const) {
      expect(ENSEMBLE_PRESETS[mode].rateHz).toBeGreaterThan(0)
      const [left, right] = await renderChannels(0.4, (speakers) => {
        const ens = createEnsemble(mode, 1)
        const osc = new Tone.Oscillator({ type: 'sawtooth', frequency: 220 })
        osc.connect(ens.input)
        ens.output.connect(speakers)
        osc.start(0)
        ens.setWet(Number.NaN, 0)
        ens.setWet(0.95, 0.01)
        return () => {
          osc.dispose()
          ens.dispose()
        }
      })

      const l = left ?? new Float32Array()
      const r = right ?? new Float32Array()
      expect(l.every((s) => Number.isFinite(s))).toBe(true)
      expect(r.every((s) => Number.isFinite(s))).toBe(true)
      expect(peak(l, 0.05, 0.35)).toBeGreaterThan(0.05)
      expect(peak(r, 0.05, 0.35)).toBeGreaterThan(0.05)

      // L and R channels must differ because of the 120° phase-offset stereo taps.
      const diff = new Float32Array(l.length)
      for (let i = 0; i < l.length; i++) {
        diff[i] = (l[i] ?? 0) - (r[i] ?? 0)
      }
      expect(rms(diff, 0.05, 0.35)).toBeGreaterThan(0.01)
    }
  })

  it('maintains unity headroom without 3-tap overload on a 0.5 amplitude sine', async () => {
    for (const mode of ['juno', 'solina'] as const) {
      const [left, right] = await renderChannels(0.5, (speakers) => {
        const ens = createEnsemble(mode, 1)
        const osc = new Tone.Oscillator({
          type: 'sine',
          frequency: 440,
          volume: 20 * Math.log10(0.5),
        })
        osc.connect(ens.input)
        ens.output.connect(speakers)
        osc.start(0)
        return () => {
          osc.dispose()
          ens.dispose()
        }
      })

      const l = left ?? new Float32Array()
      const r = right ?? new Float32Array()
      expect(peak(l, 0.08, 0.45)).toBeLessThanOrEqual(0.65)
      expect(peak(r, 0.08, 0.45)).toBeLessThanOrEqual(0.65)
    }
  })
})
