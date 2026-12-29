import { describe, expect, it } from 'vite-plus/test'
import { crestDbOf, spectral4Of, subMonoCorrOf } from '../src/measure.js'

const SR = 44_100

function makeSine(hz: number, seconds: number, invertRight = false) {
  const length = Math.round(SR * seconds)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const v = 0.5 * Math.sin((2 * Math.PI * hz * i) / SR)
    left[i] = v
    right[i] = invertRight ? -v : v
  }
  return { left, right }
}

describe('4-band calibration metrics', () => {
  it('classifies sub, lowMid, presence, and air bands accurately', () => {
    const sub = spectral4Of(makeSine(60, 0.5), SR)
    expect(sub.sub).toBeGreaterThan(-1)
    expect(sub.air).toBeLessThan(-20)

    const lowMid = spectral4Of(makeSine(250, 0.5), SR)
    expect(lowMid.lowMid).toBeGreaterThan(-1)

    const presence = spectral4Of(makeSine(1500, 0.5), SR)
    expect(presence.presence).toBeGreaterThan(-1)

    const air = spectral4Of(makeSine(8000, 0.5), SR)
    expect(air.air).toBeGreaterThan(-1)
  })

  it('measures sub-120Hz mono correlation near +1 for mono and -1 for inverted stereo', () => {
    expect(subMonoCorrOf(makeSine(60, 0.5, false), SR)).toBeGreaterThan(0.99)
    expect(subMonoCorrOf(makeSine(60, 0.5, true), SR)).toBeLessThan(-0.99)
  })

  it('computes finite positive crest factor for a steady sine wave', () => {
    const crest = crestDbOf(makeSine(440, 1), SR)
    expect(Number.isFinite(crest)).toBe(true)
    expect(crest).toBeGreaterThan(0)
    expect(crest).toBeLessThan(10)
  })
})
