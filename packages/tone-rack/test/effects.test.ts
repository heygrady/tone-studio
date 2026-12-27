import { renderChannels } from '@heygrady/tone-core/nodes'
import { getContext } from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { dB, peak, rms } from '../../../test/levels.ts'
import {
  canPlay,
  createEffects,
  EFFECT_NOTES,
  EFFECTS,
  isEffects,
  type Knobs,
  makeEffect,
  riserFx,
} from '../src/index.js'

const renderEffect = async (
  note: number,
  seconds: number,
  knobs: Partial<Knobs> = {}
) => {
  const [left, right] = await renderChannels(seconds, (speakers) => {
    const fx = createEffects(riserFx)
    fx.output.connect(speakers)
    for (const [knob, value] of Object.entries(knobs)) {
      fx.turn(knob as keyof Knobs, value, 0.001)
    }
    const { transport } = getContext()
    transport.schedule((at) => {
      fx.play({ kind: 'on', part: 'effects', at, note, loudness: 110 })
    }, 0.05)
    return () => fx.dispose()
  })
  if (!left || !right) throw new Error('nothing was recorded')
  return { left, right }
}

describe('riser-fx', () => {
  it('registers riser-fx in EFFECTS with expected note mapping', () => {
    expect(isEffects('riser-fx')).toBe(true)
    expect(isEffects('warm-pad')).toBe(false)
    expect(EFFECTS['riser-fx']).toBe(riserFx)
    expect(canPlay(riserFx, EFFECT_NOTES.boom)).toBe(true)
    expect(canPlay(riserFx, EFFECT_NOTES.riser)).toBe(true)
    expect(canPlay(riserFx, EFFECT_NOTES.swell)).toBe(true)
    expect(canPlay(riserFx, 55)).toBe(false)
  })

  it('synthesizes deterministic buffers for boom, riser, and swell', () => {
    const boomA = makeEffect('boom', 44100, 1)
    const boomB = makeEffect('boom', 44100, 1)
    expect(boomA.length).toBe(boomB.length)
    expect(boomA[1000]).toBe(boomB[1000])

    // Riser builds energy from start to end
    const riser = makeEffect('riser', 44100, 1)
    const early = rms(riser, 0, 1)
    const late = rms(riser, 3, 3.95)
    expect(late).toBeGreaterThan(early * 4)

    // Swell builds energy from start to end
    const swell = makeEffect('swell', 44100, 1)
    const swellEarly = rms(swell, 0, 0.5)
    const swellLate = rms(swell, 1.5, 1.95)
    expect(swellLate).toBeGreaterThan(swellEarly * 4)
  })

  it('plays audible boom (48), riser (60), and swell (62) with stereo space', async () => {
    const boom = await renderEffect(EFFECT_NOTES.boom, 1.5, { space: 0.2 })
    expect(dB(peak(boom.left, 0, 1.5))).toBeGreaterThan(-18)

    const riser = await renderEffect(EFFECT_NOTES.riser, 4.5, { space: 0.8 })
    expect(dB(peak(riser.left, 0, 4.5))).toBeGreaterThan(-18)
    // Space adds stereo difference between L and R
    const diff = riser.left.map((v, i) => v - (riser.right[i] ?? 0))
    expect(dB(rms(diff, 2, 4))).toBeGreaterThan(-30)

    const swell = await renderEffect(EFFECT_NOTES.swell, 2.5, { space: 0.6 })
    expect(dB(peak(swell.left, 0, 2.5))).toBeGreaterThan(-18)
  })

  it('scales riser and swell durations accurately to active tempo (BPM)', () => {
    const rate = 44100
    const riser90 = makeEffect('riser', rate, 1, 90)
    const riser120 = makeEffect('riser', rate, 1, 120)
    const riser140 = makeEffect('riser', rate, 1, 140)
    // 2 bars = 8 beats: 90 BPM -> 5.33s, 120 BPM -> 4.0s, 140 BPM -> 3.43s
    expect(riser90.length / rate).toBeCloseTo((8 * 60) / 90, 2)
    expect(riser120.length / rate).toBeCloseTo(4, 2)
    expect(riser140.length / rate).toBeCloseTo((8 * 60) / 140, 2)

    const swell90 = makeEffect('swell', rate, 1, 90)
    const swell140 = makeEffect('swell', rate, 1, 140)
    expect(swell90.length / rate).toBeCloseTo((4 * 60) / 90, 2)
    expect(swell140.length / rate).toBeCloseTo((4 * 60) / 140, 2)
  })
})
