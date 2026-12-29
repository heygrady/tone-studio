import { renderChannels } from '@heygrady/tone-core/nodes'
import { getContext } from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { dB, peak, rms } from '../../../test/levels.ts'
import {
  canPlay,
  createEffects,
  EFFECT_NOTES,
  type EffectVoice,
  type Knobs,
  makeEffect,
  riserFx,
  tonicSubHz,
} from '../src/index.js'

/** Estimate dominant pitch in Hz via positive-going zero crossings. */
function estimateZeroCrossHz(
  samples: Float32Array,
  sampleRate: number,
  startSec: number,
  endSec: number
): number {
  const from = Math.max(1, Math.floor(startSec * sampleRate))
  const to = Math.min(samples.length, Math.floor(endSec * sampleRate))
  let crossings = 0
  for (let i = from; i < to; i++) {
    const prev = samples[i - 1] ?? 0
    const curr = samples[i] ?? 0
    if (prev <= 0 && curr > 0) crossings += 1
  }
  return crossings / Math.max(1e-6, (to - from) / sampleRate)
}

const renderVoice = async (
  note: number,
  seconds: number,
  options: {
    knobs?: Partial<Knobs>
    rootMidi?: number
    tempo?: number
    tap?: 'output' | 'subOutput' | 'airOutput'
  } = {}
) => {
  const tap = options.tap ?? 'output'
  const [left, right] = await renderChannels(seconds, (speakers) => {
    const fx = createEffects(riserFx, {
      tempo: options.tempo ?? 120,
      rootMidi: options.rootMidi ?? 33,
    })
    fx[tap].connect(speakers)
    for (const [knob, value] of Object.entries(options.knobs ?? {})) {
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

describe('ear-candy DSP voices & zero-churn effects rack', () => {
  it('registers all 5 ear-candy voices in EFFECT_NOTES with valid canPlay', () => {
    const voices: readonly EffectVoice[] = [
      'boom',
      'impact',
      'riser',
      'swell',
      'downlifter',
    ]
    for (const voice of voices) {
      expect(canPlay(riserFx, EFFECT_NOTES[voice])).toBe(true)
    }
    expect(canPlay(riserFx, 55)).toBe(false)
  })

  it('folds tonicSubHz cleanly into the E1..D#2 (41..78 Hz) club sub octave', () => {
    expect(tonicSubHz(28)).toBeCloseTo(41.2, 1) // E1
    expect(tonicSubHz(42)).toBeCloseTo(46.25, 1) // F#1 (from F#2)
    expect(tonicSubHz(33)).toBeCloseTo(55.0, 1) // A1
    expect(tonicSubHz(57)).toBeCloseTo(55.0, 1) // A3 -> A1
    expect(tonicSubHz(60)).toBeCloseTo(65.41, 1) // C4 -> C2
    expect(tonicSubHz(39)).toBeCloseTo(77.78, 1) // D#2
  })

  it('key-locks sub-boom pitch accurately across A, C, and F# tonics', () => {
    const rate = 44100
    const cases = [
      { name: 'F#', rootMidi: 42, expectedHz: 46.25 },
      { name: 'A', rootMidi: 33, expectedHz: 55.0 },
      { name: 'C', rootMidi: 60, expectedHz: 65.41 },
    ]
    for (const { rootMidi, expectedHz } of cases) {
      const boom = makeEffect('boom', rate, 1, 120, rootMidi)
      const measuredHz = estimateZeroCrossHz(boom, rate, 0.5, 1.5)
      expect(Math.abs(measuredHz - expectedHz)).toBeLessThan(4.5)
    }
  })

  it('synthesizes falling downlifter wash and punchy layered impact deterministically', () => {
    const rate = 44100
    const downA = makeEffect('downlifter', rate, 1, 120, 33)
    const downB = makeEffect('downlifter', rate, 1, 120, 33)
    expect(downA.length).toBe(downB.length)
    expect(downA[2048]).toBe(downB[2048])

    // Downlifter starts loud and decays smoothly (inverse of riser)
    const early = rms(downA, 0.05, 0.6)
    const late = rms(downA, 2.5, 3.8)
    expect(early).toBeGreaterThan(late * 3)

    // Impact hits hard in the opening 200ms and settles into metallic tail
    const impact = makeEffect('impact', rate, 1, 120, 60)
    const punch = rms(impact, 0, 0.25)
    const tail = rms(impact, 1.2, 2.0)
    expect(punch).toBeGreaterThan(tail * 2.5)
  })

  it('avoids cache-flush thrashing across smooth DJ tempo glides (zero re-synthesis)', async () => {
    await renderChannels(0.5, (speakers) => {
      const fx = createEffects(riserFx, { tempo: 96, rootMidi: 33 })
      fx.output.connect(speakers)

      // Initial triggers synthesize once per voice
      fx.play({
        kind: 'on',
        part: 'effects',
        at: 0.01,
        note: EFFECT_NOTES.riser,
        loudness: 100,
      })
      fx.play({
        kind: 'on',
        part: 'effects',
        at: 0.02,
        note: EFFECT_NOTES.downlifter,
        loudness: 100,
      })
      expect(fx.getStats().synthCount).toBe(2)

      // Glide tempo across 10 steps (96 -> 132 BPM) and re-trigger both voices
      for (let step = 1; step <= 10; step++) {
        fx.setTempo(96 + step * 3.6)
        fx.play({
          kind: 'on',
          part: 'effects',
          at: 0.02 + step * 0.02,
          note: step % 2 === 0 ? EFFECT_NOTES.riser : EFFECT_NOTES.downlifter,
          loudness: 100,
        })
      }

      // Zero cache flushes and zero re-syntheses across the entire tempo glide!
      expect(fx.getStats().synthCount).toBe(2)
      expect(fx.getStats().cacheSize).toBe(2)
      return () => fx.dispose()
    })
  })

  it('renders finite non-silent stereo audio for all 5 ear-candy voices', async () => {
    const cases: Array<{ voice: EffectVoice; seconds: number }> = [
      { voice: 'boom', seconds: 1.0 },
      { voice: 'impact', seconds: 1.0 },
      { voice: 'riser', seconds: 4.2 },
      { voice: 'swell', seconds: 2.2 },
      { voice: 'downlifter', seconds: 1.5 },
    ]
    for (const { voice, seconds } of cases) {
      const { left, right } = await renderVoice(EFFECT_NOTES[voice], seconds, {
        knobs: { space: 0.7 },
        rootMidi: 60,
      })
      let hasNan = false
      for (let i = 0; i < left.length; i++) {
        if (!Number.isFinite(left[i] ?? 0) || !Number.isFinite(right[i] ?? 0)) {
          hasNan = true
          break
        }
      }
      expect(hasNan, `${voice} produced NaN`).toBe(false)
      expect(dB(peak(left, 0, seconds)), `${voice} silent`).toBeGreaterThan(-24)
      expect(peak(left, 0, seconds)).toBeLessThanOrEqual(1.0)
      expect(peak(right, 0, seconds)).toBeLessThanOrEqual(1.0)
    }
  })

  it('routes sub-booms bone-dry mono to subOutput and wide sweeps to airOutput', async () => {
    // Boom -> subOutput is audible and strictly mono (L === R)
    const subBoom = await renderVoice(EFFECT_NOTES.boom, 0.8, {
      knobs: { space: 0.9 },
      tap: 'subOutput',
    })
    expect(dB(peak(subBoom.left, 0, 0.8))).toBeGreaterThan(-18)
    const subDiff = subBoom.left.map((v, i) => v - (subBoom.right[i] ?? 0))
    expect(peak(subDiff, 0, 0.8)).toBeLessThan(1e-5)

    // Boom -> airOutput stays silent
    const airBoom = await renderVoice(EFFECT_NOTES.boom, 0.8, {
      knobs: { space: 0.9 },
      tap: 'airOutput',
    })
    expect(peak(airBoom.left, 0, 0.8)).toBeLessThan(1e-5)

    // Downlifter -> airOutput is audible and stereo-wide
    const airDown = await renderVoice(EFFECT_NOTES.downlifter, 1.2, {
      knobs: { space: 0.9 },
      tap: 'airOutput',
    })
    expect(dB(peak(airDown.left, 0, 1.2))).toBeGreaterThan(-20)
    const airDiff = airDown.left.map((v, i) => v - (airDown.right[i] ?? 0))
    expect(dB(rms(airDiff, 0.1, 0.9))).toBeGreaterThan(-34)

    // Downlifter -> subOutput stays silent
    const subDown = await renderVoice(EFFECT_NOTES.downlifter, 1.2, {
      knobs: { space: 0.9 },
      tap: 'subOutput',
    })
    expect(peak(subDown.left, 0, 1.2)).toBeLessThan(1e-5)
  })

  it('enforces bounded active-source cleanup (<= 8) with zero leaks on dispose', async () => {
    await renderChannels(0.6, (speakers) => {
      const fx = createEffects(riserFx, { tempo: 120, rootMidi: 33 })
      fx.output.connect(speakers)

      for (let i = 0; i < 20; i++) {
        fx.play({
          kind: 'on',
          part: 'effects',
          at: 0.01 + i * 0.01,
          note: EFFECT_NOTES.impact,
          loudness: 100,
        })
        expect(fx.getStats().activeSources).toBeLessThanOrEqual(8)
      }

      fx.dispose()
      expect(fx.getStats().activeSources).toBe(0)
      expect(fx.getStats().cacheSize).toBe(0)
      return () => {}
    })
  })
})
