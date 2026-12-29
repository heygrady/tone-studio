import { renderChannels } from '@heygrady/tone-core/nodes'
import { DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { createDrumMachine } from '../src/createDrumMachine.js'
import { makeDrum } from '../src/drums/makeDrum.js'
import { DRUM_MACHINES } from '../src/profiles/index.js'

const SAMPLE_RATE = 44100

/** Measure 80ms attack RMS in dBFS (the studio-calibrated loudness window for percussion). */
function rms80msDb(samples: Float32Array, rate = SAMPLE_RATE): number {
  const count = Math.min(samples.length, Math.floor(rate * 0.08))
  let sum = 0
  for (let i = 0; i < count; i++) {
    const s = samples[i] ?? 0
    sum += s * s
  }
  return 20 * Math.log10(Math.sqrt(sum / Math.max(1, count)) + 1e-12)
}

/**
 * Estimate dominant spectral centroid via zero-crossing rate over the active
 * attack/body window (first 80ms, or full buffer if shorter).
 */
function zeroCrossingHz(samples: Float32Array, rate = SAMPLE_RATE): number {
  const count = Math.min(samples.length, Math.floor(rate * 0.08))
  if (count < 2) return 0
  let crossings = 0
  let prev = samples[0] ?? 0
  for (let i = 1; i < count; i++) {
    const cur = samples[i] ?? 0
    if ((prev >= 0 && cur < 0) || (prev < 0 && cur >= 0)) crossings++
    prev = cur
  }
  const durationSec = count / rate
  return crossings / (2 * durationSec)
}

/** Studio-calibrated 80ms-attack RMS target windows (dBFS) per percussion voice. */
const VOICE_WINDOWS: Readonly<
  Record<string, readonly [minDb: number, maxDb: number]>
> = {
  kick: [-7.0, -2.5],
  snare: [-10.0, -4.5],
  clap: [-14.5, -10.5],
  crash: [-13.0, -9.5],
  open: [-16.0, -12.5],
  ride: [-18.0, -14.5],
  hat: [-19.5, -16.0],
  shaker: [-23.0, -19.0],
  tamb: [-23.0, -19.0],
}

/** High-frequency percussion voices that must stay in the audible presence band. */
const CYMBAL_VOICES = [
  'hat',
  'open',
  'crash',
  'ride',
  'shaker',
  'tamb',
] as const
const MIN_CENTROID_HZ = 4000
const MAX_CENTROID_HZ = 9200

describe('drum kit per-voice acoustic balance (rms80ms + spectral presence)', () => {
  for (const [kitName, kit] of Object.entries(DRUM_MACHINES)) {
    it(`${kitName}: keeps all high-crest percussion voices inside studio rms80ms pockets`, () => {
      const kickSpec = kit.drums.kick
      expect(kickSpec).toBeDefined()
      if (!kickSpec) return
      const kickRms = rms80msDb(makeDrum(kickSpec, SAMPLE_RATE))

      for (const [voice, [minDb, maxDb]] of Object.entries(VOICE_WINDOWS)) {
        const spec = kit.drums[voice as keyof typeof kit.drums]
        expect(spec, `${kitName}.${voice} missing`).toBeDefined()
        if (!spec) continue
        const buf = makeDrum(spec, SAMPLE_RATE)
        const measured = rms80msDb(buf)
        expect(
          measured,
          `${kitName}.${voice} rms80ms=${measured.toFixed(1)} dB outside [${minDb}, ${maxDb}]`
        ).toBeGreaterThanOrEqual(minDb)
        expect(
          measured,
          `${kitName}.${voice} rms80ms=${measured.toFixed(1)} dB outside [${minDb}, ${maxDb}]`
        ).toBeLessThanOrEqual(maxDb)
        if (voice !== 'kick' && voice !== 'snare') {
          // Never louder than kick, never buried more than 20 dB below kick.
          expect(measured).toBeLessThan(kickRms)
          expect(kickRms - measured).toBeLessThanOrEqual(20)
        }
      }
    })

    it(`${kitName}: places hats, cymbals, shaker and tamb in audible presence band (4.0–9.2 kHz)`, () => {
      for (const voice of CYMBAL_VOICES) {
        const spec = kit.drums[voice]
        expect(spec, `${kitName}.${voice} missing`).toBeDefined()
        if (!spec) continue
        const buf = makeDrum(spec, SAMPLE_RATE)
        const estHz = zeroCrossingHz(buf)
        expect(
          estHz,
          `${kitName}.${voice} estHz=${Math.round(estHz)} Hz outside [${MIN_CENTROID_HZ}, ${MAX_CENTROID_HZ}]`
        ).toBeGreaterThanOrEqual(MIN_CENTROID_HZ)
        expect(
          estHz,
          `${kitName}.${voice} estHz=${Math.round(estHz)} Hz outside [${MIN_CENTROID_HZ}, ${MAX_CENTROID_HZ}]`
        ).toBeLessThanOrEqual(MAX_CENTROID_HZ)
      }
    })
  }

  it('maintains equal-power parity between panned and center voices in live createDrumMachine', async () => {
    const base = DRUM_MACHINES['gated-80s']
    expect(base).toBeDefined()
    if (!base) return

    // Compare identical snare synthesis routed center (pan=0) vs panned (pan=0.22 at space=0).
    const pannedKit = {
      ...base,
      drums: {
        ...base.drums,
        rim: { ...base.drums.snare, pan: 0.22 },
      },
    }

    const measureVoice = async (note: number) => {
      const [left, right] = await renderChannels(0.25, (speakers) => {
        const drums = createDrumMachine(pannedKit)
        drums.turn('space', 0, 0)
        drums.output.connect(speakers)
        drums.play({ kind: 'on', part: 'drums', note, at: 0, loudness: 110 })
        return () => drums.dispose()
      })
      if (!left || !right) throw new Error('missing stereo channels')
      return (rms80msDb(left) + rms80msDb(right)) / 2
    }

    const centerDb = await measureVoice(DRUM_NOTES.snare)
    const pannedDb = await measureVoice(DRUM_NOTES.rim)
    expect(Math.abs(pannedDb - centerDb)).toBeLessThan(0.5)
  })
})
