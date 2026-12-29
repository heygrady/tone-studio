import { describe, expect, it } from 'vite-plus/test'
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

describe('drum kit per-voice acoustic balance (rms80ms)', () => {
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
  }
})
