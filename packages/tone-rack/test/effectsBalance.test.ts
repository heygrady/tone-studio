import {
  measureBufferPeakDb,
  measureBufferRmsDb,
  velocityToGain,
} from '@heygrady/tone-core'
import { describe, expect, it } from 'vite-plus/test'
import {
  discoSweep,
  type EffectsProfile,
  type EffectVoice,
  makeEffect,
  progWash,
  riserFx,
} from '../src/index.js'

const SAMPLE_RATE = 44_100
/** 200 ms active window for perceived loudness of FX sweeps, swells, and impacts. */
const ACTIVE_WINDOW_SAMPLES = Math.round(0.2 * SAMPLE_RATE)
/** Typical MIDI loudness used when triggering transition FX in arrangements. */
const NOMINAL_FX_LOUDNESS = 110

const PROFILES: readonly {
  readonly name: string
  readonly profile: EffectsProfile
}[] = [
  { name: 'riser-fx', profile: riserFx },
  { name: 'disco-sweep', profile: discoSweep },
  { name: 'prog-wash', profile: progWash },
]

const VOICES: readonly EffectVoice[] = [
  'boom',
  'impact',
  'riser',
  'swell',
  'downlifter',
]

describe('per-voice effects loudness contract', () => {
  it('keeps all 5 voices across all 3 FX profiles cleanly calibrated (no buried voices or clipping)', () => {
    const velDb = 20 * Math.log10(velocityToGain(NOMINAL_FX_LOUDNESS, 'fx'))
    const rows: Array<{
      readonly label: string
      readonly rawRmsDb: number
      readonly rawPeakDb: number
      readonly outRmsDb: number
      readonly outPeakDb: number
    }> = []

    for (const { name, profile } of PROFILES) {
      const character = profile.character ?? 'synthwave'
      for (const voice of VOICES) {
        const samples = makeEffect(voice, SAMPLE_RATE, 1, 120, 33, character)
        const rawRmsDb = measureBufferRmsDb(samples, ACTIVE_WINDOW_SAMPLES)
        const rawPeakDb = measureBufferPeakDb(samples)
        const outRmsDb = rawRmsDb + profile.level + velDb
        const outPeakDb = rawPeakDb + profile.level + velDb
        rows.push({
          label: `${name}/${voice}`,
          rawRmsDb,
          rawPeakDb,
          outRmsDb,
          outPeakDb,
        })
      }
    }

    const table = rows
      .map(
        (r) =>
          `${r.label.padEnd(24)} rawRms=${r.rawRmsDb.toFixed(1)} dB  rawPeak=${r.rawPeakDb.toFixed(1)} dB  outRms=${r.outRmsDb.toFixed(1)} dBFS  outPeak=${r.outPeakDb.toFixed(1)} dBFS`
      )
      .join('\n')
    console.info(`\n[effects loudness audit]\n${table}\n`)

    for (const row of rows) {
      expect(
        row.rawPeakDb,
        `${row.label} raw buffer must not clip (> -0.5 dBFS)`
      ).toBeLessThanOrEqual(-0.5)
      expect(
        row.outRmsDb,
        `${row.label} active-window output RMS must not be buried (< -26 dBFS)`
      ).toBeGreaterThanOrEqual(-26)
      expect(
        row.outRmsDb,
        `${row.label} active-window output RMS must not be overly hot (> -12 dBFS)`
      ).toBeLessThanOrEqual(-12)
      expect(
        row.outPeakDb,
        `${row.label} output peak must stay below -1 dBFS`
      ).toBeLessThanOrEqual(-1)
    }

    // Per-profile voice spread should stay within 6 dB across all 5 voices
    for (const { name } of PROFILES) {
      const group = rows.filter((r) => r.label.startsWith(`${name}/`))
      const rmsValues = group.map((r) => r.outRmsDb)
      const spread = Math.max(...rmsValues) - Math.min(...rmsValues)
      expect(
        spread,
        `${name} voice loudness spread (${spread.toFixed(1)} dB) must stay <= 6 dB`
      ).toBeLessThanOrEqual(6)
    }
  })
})
