import * as Tone from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import {
  createParallelBlend,
  createSummingBus,
  renderChannels,
  summingTrimGain,
} from '../src/nodes/index.js'

describe('summingTrimGain', () => {
  it('computes coherent (1/N) and uncorrelated (1/sqrt(N)) trim gains safely', () => {
    expect(summingTrimGain(3, 'coherent')).toBeCloseTo(1 / 3, 6)
    expect(summingTrimGain(4, 'uncorrelated')).toBeCloseTo(0.5, 6)
    expect(summingTrimGain(0, 'coherent')).toBe(1)
    expect(summingTrimGain(Number.NaN, 'uncorrelated')).toBe(1)
  })
})

describe('createSummingBus', () => {
  it('normalizes 3 coherent summed oscillators to unity headroom', async () => {
    const [left] = await renderChannels(0.25, (dest) => {
      const bus = createSummingBus({ taps: 3, law: 'coherent' })
      expect(bus.trimGain).toBeCloseTo(1 / 3, 6)
      bus.output.connect(dest)
      const oscs = [0, 1, 2].map(() => {
        const osc = new Tone.Oscillator({ type: 'sine', frequency: 440 })
        osc.connect(bus.input)
        osc.start(0)
        return osc
      })
      return () => {
        for (const osc of oscs) osc.dispose()
        bus.dispose()
      }
    })
    let peak = 0
    for (const s of left ?? []) peak = Math.max(peak, Math.abs(s))
    expect(peak).toBeGreaterThan(0.85)
    expect(peak).toBeLessThanOrEqual(1.02)
  })
})

describe('createParallelBlend', () => {
  it('blends dry and wet with equal power and clamps NaN wet safely', async () => {
    const measure = async (wet: number) => {
      const [left] = await renderChannels(0.3, (dest) => {
        const blend = createParallelBlend({ initialWet: wet, rampSec: 0 })
        const dry = new Tone.Oscillator({
          type: 'sine',
          frequency: 440,
          volume: -6,
        })
        dry.connect(blend.input)
        blend.wetSend.connect(blend.wetReturn)
        blend.output.connect(dest)
        dry.start(0)
        blend.setWet(Number.NaN, 0)
        blend.setWet(wet, 0)
        return () => {
          dry.dispose()
          blend.dispose()
        }
      })
      let max = 0
      for (const s of left ?? []) max = Math.max(max, Math.abs(s))
      return max
    }

    const dryOnly = await measure(0)
    const half = await measure(0.5)
    const wetOnly = await measure(1)

    expect(dryOnly).toBeGreaterThan(0.4)
    expect(wetOnly).toBeCloseTo(dryOnly, 2)
    // In-phase cos(45°) + sin(45°) = sqrt(2) * dry
    expect(half).toBeGreaterThan(dryOnly * 1.2)
  })
})
