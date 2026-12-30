import { measureBufferRmsDb } from '@heygrady/tone-core'
import { renderChannels } from '@heygrady/tone-core/nodes'
import { DRUM_NOTES, DRUM_VOICES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { createDrumMachine } from '../src/createDrumMachine.js'
import { makeDrum } from '../src/drums/makeDrum.js'
import { DRUM_MACHINES } from '../src/profiles/index.js'

const SAMPLE_RATE = 44100
/** 25ms active-window RMS matching `makeDrum` studio normalization. */
const ACTIVE_WINDOW = Math.round(SAMPLE_RATE * 0.025)

/** Measure 25ms active-window RMS in dBFS. */
function activeRmsDb(samples: Float32Array, rate = SAMPLE_RATE): number {
  return measureBufferRmsDb(
    samples,
    Math.min(samples.length, Math.round(rate * 0.025))
  )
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

/**
 * Studio-calibrated 25ms active-window RMS pockets (dBFS) across all 14 drum
 * voices. Because `makeDrum` normalizes by active-window RMS (never peak),
 * high-crest metallic/noise voices sit within 1.5–4.0 dB of kick/snare so real
 * song MIDI velocities (`hat ~88`, `ride ~80`, `shaker ~75`) remain clearly
 * audible in full-band mixes.
 */
const VOICE_WINDOWS: Readonly<
  Record<string, readonly [minDb: number, maxDb: number]>
> = {
  kick: [-7.0, -5.0],
  snare: [-8.0, -5.5],
  clap: [-8.5, -6.5],
  tomhi: [-8.0, -5.5],
  tommid: [-8.0, -5.5],
  tomlo: [-8.0, -5.5],
  crash: [-9.5, -7.5],
  open: [-9.5, -7.0],
  ride: [-9.5, -7.0],
  hat: [-10.0, -7.5],
  rim: [-10.0, -7.0],
  tamb: [-10.0, -7.5],
  cowbell: [-10.0, -7.0],
  shaker: [-10.5, -8.0],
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

describe('drum kit per-voice acoustic balance (active RMS + spectral presence)', () => {
  for (const [kitName, kit] of Object.entries(DRUM_MACHINES)) {
    it(`${kitName}: keeps all 14 voices inside studio active-RMS pockets`, () => {
      const kickSpec = kit.drums.kick
      expect(kickSpec).toBeDefined()
      if (!kickSpec) return
      const kickRms = activeRmsDb(makeDrum(kickSpec, SAMPLE_RATE))

      for (const voice of DRUM_VOICES) {
        const bounds = VOICE_WINDOWS[voice]
        expect(bounds, `missing VOICE_WINDOWS entry for ${voice}`).toBeDefined()
        if (!bounds) continue
        const [minDb, maxDb] = bounds
        const spec = kit.drums[voice]
        expect(spec, `${kitName}.${voice} missing`).toBeDefined()
        if (!spec) continue
        const buf = makeDrum(spec, SAMPLE_RATE)
        const measured = measureBufferRmsDb(
          buf,
          Math.min(buf.length, ACTIVE_WINDOW)
        )
        expect(
          measured,
          `${kitName}.${voice} activeRms=${measured.toFixed(1)} dB outside [${minDb}, ${maxDb}]`
        ).toBeGreaterThanOrEqual(minDb)
        expect(
          measured,
          `${kitName}.${voice} activeRms=${measured.toFixed(1)} dB outside [${minDb}, ${maxDb}]`
        ).toBeLessThanOrEqual(maxDb)
        if (voice !== 'kick' && voice !== 'snare') {
          // Never louder than kick, never buried more than 4.5 dB below kick
          // before MIDI velocity scaling.
          expect(measured).toBeLessThanOrEqual(kickRms + 0.1)
          expect(kickRms - measured).toBeLessThanOrEqual(4.5)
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
      return (activeRmsDb(left) + activeRmsDb(right)) / 2
    }

    const centerDb = await measureVoice(DRUM_NOTES.snare)
    const pannedDb = await measureVoice(DRUM_NOTES.rim)
    expect(Math.abs(pannedDb - centerDb)).toBeLessThan(0.5)
  })
})
