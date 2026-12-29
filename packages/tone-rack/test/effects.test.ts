import { renderChannels } from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'
import { getContext } from 'tone'
import { describe, expect, it, vi } from 'vite-plus/test'
import { dB, peak, rms } from '../../../test/levels.ts'
import {
  canPlay,
  createEffects,
  discoSweep,
  EFFECT_NAMES,
  EFFECT_NOTES,
  EFFECTS,
  isEffects,
  type Knobs,
  makeEffect,
  progWash,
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

  it('registers riser-fx, disco-sweep, and prog-wash with distinct finite stereo buffers across all 5 voices', async () => {
    expect(EFFECT_NAMES).toEqual(['riser-fx', 'disco-sweep', 'prog-wash'])
    expect(EFFECTS['disco-sweep']).toBe(discoSweep)
    expect(EFFECTS['prog-wash']).toBe(progWash)

    const voices = ['boom', 'impact', 'riser', 'swell', 'downlifter'] as const
    for (const voice of voices) {
      const synth = makeEffect(voice, 22050, 1, 120, 33, 'synthwave')
      const disco = makeEffect(voice, 22050, 1, 120, 33, 'disco')
      const prog = makeEffect(voice, 22050, 1, 120, 33, 'prog')

      for (const buf of [synth, disco, prog]) {
        expect(buf.length).toBeGreaterThan(1000)
        let peakVal = 0
        for (let i = 0; i < buf.length; i++) {
          const s = buf[i] ?? 0
          expect(Number.isFinite(s)).toBe(true)
          peakVal = Math.max(peakVal, Math.abs(s))
        }
        expect(peakVal).toBeGreaterThan(0.5)
      }

      // Each genre character produces a measurably distinct waveform.
      const diffSD = synth.reduce(
        (acc, v, i) => acc + Math.abs(v - (disco[i] ?? 0)),
        0
      )
      const diffSP = synth.reduce(
        (acc, v, i) => acc + Math.abs(v - (prog[i] ?? 0)),
        0
      )
      expect(diffSD).toBeGreaterThan(50)
      expect(diffSP).toBeGreaterThan(50)
    }

    // Verify stereo offline playback for disco-sweep and prog-wash.
    for (const profile of [discoSweep, progWash]) {
      const [left, right] = await renderChannels(0.8, (speakers) => {
        const fx = createEffects(profile)
        fx.output.connect(speakers)
        fx.turn('space', 0.75, 0)
        const { transport } = getContext()
        transport.schedule((at) => {
          fx.play({
            kind: 'on',
            part: 'effects',
            at,
            note: EFFECT_NOTES.impact,
            loudness: 110,
          })
        }, 0.05)
        return () => fx.dispose()
      })
      expect(left).toBeDefined()
      expect(right).toBeDefined()
      if (!left || !right) return
      expect(dB(peak(left, 0, 0.8))).toBeGreaterThan(-18)
      for (let i = 0; i < left.length; i++) {
        expect(Number.isFinite(left[i])).toBe(true)
        expect(Number.isFinite(right[i])).toBe(true)
      }
    }
  }, 30_000)

  it('lazy-allocates Tone.Chorus only when space > 0', () => {
    Tone.setContext(new Tone.OfflineContext(2, 0.2, 44_100))
    const startSpy = vi.spyOn(Tone.Chorus.prototype, 'start')
    try {
      const fx = createEffects(riserFx)
      // Default PLAIN_KNOBS.space === 0: Tone.Chorus must not be allocated or started.
      expect(startSpy).not.toHaveBeenCalled()
      fx.turn('space', 0, 0)
      expect(startSpy).not.toHaveBeenCalled()

      // Turning space > 0 lazily allocates and starts Tone.Chorus exactly once.
      fx.turn('space', 0.6, 0)
      expect(startSpy).toHaveBeenCalledTimes(1)

      // Subsequent space updates reuse the existing chorus branch.
      fx.turn('space', 0.9, 0)
      expect(startSpy).toHaveBeenCalledTimes(1)

      fx.dispose()
    } finally {
      startSpy.mockRestore()
    }
  })
})
