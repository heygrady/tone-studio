import { describe, expect, it } from 'vite-plus/test'
import { analyzeTransitionAudio, scoreTransition } from '../src/transition.js'

const SR = 44_100

function makeTone(hz: number, seconds: number, amp = 0.25) {
  const length = Math.round(SR * seconds)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const v = amp * Math.sin((2 * Math.PI * hz * i) / SR)
    left[i] = v
    right[i] = v
  }
  return { left, right }
}

describe('analyzeTransitionAudio', () => {
  it('passes a clean equal-power handoff with matched levels', () => {
    const a = makeTone(220, 2.0, 0.22)
    const b = makeTone(330, 2.0, 0.22)
    const result = analyzeTransitionAudio(a, b, {
      fadeFrames: Math.round(SR * 0.8),
      sampleRate: SR,
    })
    expect(result.ok).toBe(true)
    expect(result.hasNaN).toBe(false)
    expect(result.truePeakDb).toBeLessThanOrEqual(-0.3)
    expect(result.dropoutCount).toBe(0)
    expect(result.loudnessJumpDb).toBeLessThanOrEqual(8.0)
    expect(result.issues).toEqual([])
  })

  it('flags non-finite samples', () => {
    const a = makeTone(220, 1.0, 0.2)
    const b = makeTone(330, 1.0, 0.2)
    b.left[100] = Number.NaN
    const result = analyzeTransitionAudio(a, b, {
      fadeFrames: Math.round(SR * 0.4),
      sampleRate: SR,
    })
    expect(result.ok).toBe(false)
    expect(result.hasNaN).toBe(true)
    expect(result.issues.some((i) => i.includes('non-finite'))).toBe(true)
  })

  it('flags clipping above -0.3 dBTP', () => {
    const a = makeTone(220, 1.5, 0.99)
    const b = makeTone(220, 1.5, 0.99)
    const result = analyzeTransitionAudio(a, b, {
      fadeFrames: Math.round(SR * 0.5),
      sampleRate: SR,
    })
    expect(result.ok).toBe(false)
    expect(result.truePeakDb).toBeGreaterThan(-0.3)
    expect(result.issues.some((i) => i.includes('clipping'))).toBe(true)
  })

  it('flags silence dropouts across the transition window', () => {
    const a = makeTone(220, 2.0, 0.2)
    const b = makeTone(330, 2.0, 0.2)
    // Zero out a 0.6s gap inside Track B to simulate a handoff dropout
    const start = Math.round(SR * 0.8)
    const end = Math.round(SR * 1.4)
    a.left.fill(0, start, a.left.length)
    a.right.fill(0, start, a.right.length)
    b.left.fill(0, 0, end)
    b.right.fill(0, 0, end)
    const result = analyzeTransitionAudio(a, b, {
      fadeFrames: Math.round(SR * 0.5),
      sampleRate: SR,
    })
    expect(result.ok).toBe(false)
    expect(result.dropoutCount).toBeGreaterThan(0)
    expect(result.issues.some((i) => i.includes('silence dropout'))).toBe(true)
  })

  it('flags large loudness discontinuities between Track A and Track B', () => {
    const a = makeTone(220, 2.0, 0.35)
    const b = makeTone(330, 2.0, 0.04)
    const result = analyzeTransitionAudio(a, b, {
      fadeFrames: Math.round(SR * 0.6),
      sampleRate: SR,
    })
    expect(result.ok).toBe(false)
    expect(result.loudnessJumpDb).toBeGreaterThan(8.0)
    expect(
      result.issues.some((i) => i.includes('loudness discontinuity'))
    ).toBe(true)
  })
})

describe('scoreTransition', () => {
  it('renders and scores a real Track 1 -> Track 2 handoff window cleanly', async () => {
    const report = await scoreTransition({
      station: 'synthwave-fm',
      seed: 'transition-test',
      fromTrack: 1,
      outroBars: 2,
      introBars: 2,
      crossfadeBars: 1,
      fromBar: 16,
      toBar: 16,
    })
    expect(report.station).toBe('synthwave-fm')
    expect(report.fromTrack).toBe(1)
    expect(report.toTrack).toBe(2)
    expect(report.hasNaN).toBe(false)
    expect(report.truePeakDb).toBeLessThanOrEqual(-0.3)
    expect(report.dropoutCount).toBe(0)
    expect(report.ok).toBe(true)
  })
})
