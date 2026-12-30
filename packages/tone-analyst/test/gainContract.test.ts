import '../src/webAudio.js'
import type { DjStationId } from '@heygrady/tone-dj'
import { createSynth } from '@heygrady/tone-rack'
import { SYNTHS, type SynthName } from '@heygrady/tone-rack/profiles'
import { nightdrive } from '@heygrady/tone-session/rigs'
import * as Tone from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import {
  CALIBRATION_SAMPLE_RATE,
  type CalibrationPart,
  measurePresetInMix,
  renderTrackWindow,
} from '../src/calibrate.js'
import { SILENCE } from '../src/measure.js'

const STATIONS: readonly DjStationId[] = [
  'synthwave-fm',
  'french-disco',
  'space-prog',
  'tron-grid',
]

const PARITY_PRESETS: readonly {
  readonly profile: SynthName
  readonly part: CalibrationPart
}[] = [
  { profile: 'moog-bass', part: 'bass' },
  { profile: 'rolling-saw', part: 'bass' },
  { profile: 'slap-bass', part: 'bass' },
  { profile: 'warm-pad', part: 'chords' },
  { profile: 'juno-poly', part: 'chords' },
  { profile: 'rhodes-suitcase', part: 'chords' },
  { profile: 'glass-pluck', part: 'arp' },
  { profile: 'funk-strat', part: 'arp' },
  { profile: 'modular-arp', part: 'arp' },
  { profile: 'neon-lead', part: 'lead' },
  { profile: 'disco-organ', part: 'lead' },
  { profile: 'gilmour-lead', part: 'lead' },
]

function stereoRmsDb(left: Float32Array, right: Float32Array): number {
  const len = Math.min(left.length, right.length)
  if (len === 0) return SILENCE
  let sum = 0
  for (let i = 0; i < len; i++) {
    const l = left[i] ?? 0
    const r = right[i] ?? 0
    sum += (l * l + r * r) * 0.5
  }
  const meanSq = sum / len
  return meanSq <= 1e-12
    ? SILENCE
    : Math.round(10 * Math.log10(meanSq) * 10) / 10
}

async function measureWebAudioPreset(
  profile: SynthName,
  part: CalibrationPart
): Promise<number> {
  const spec = SYNTHS[profile]
  const notes = part === 'bass' ? [33] : part === 'chords' ? [57, 60, 64] : [69]
  const loudness = Math.round(0.82 * 127)
  const knobs = nightdrive.parts[part]?.knobs

  const rendered = await Tone.Offline(
    () => {
      const synth = createSynth(spec)
      synth.output.toDestination()
      if (knobs !== undefined) {
        synth.turn('tone', knobs.tone, 0)
        synth.turn('decay', knobs.decay, 0)
        synth.turn('color', knobs.color, 0)
        synth.turn('space', knobs.space, 0)
      }
      for (const note of notes) {
        synth.play({ kind: 'on', part, at: 0.01, note, loudness })
        synth.play({ kind: 'off', part, at: 1.51, note })
      }
    },
    2.0,
    2,
    CALIBRATION_SAMPLE_RATE
  )
  const left = rendered.getChannelData(0)
  const right =
    rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : left
  return stereoRmsDb(left, right)
}

describe('studio gain-staging calibration contracts', () => {
  it('keeps Verse and Chorus stems audible and drums unburied across representative stations', async () => {
    const lines: string[] = []
    for (const station of STATIONS) {
      const verse = await renderTrackWindow({
        station,
        seed: 'gain-contract',
        track: 1,
        bar: 8,
        bars: 4,
        stems: true,
      })
      const chorus = await renderTrackWindow({
        station,
        seed: 'gain-contract',
        track: 1,
        bar: 16,
        bars: 4,
        stems: true,
      })

      for (const [section, res] of [
        ['verse', verse],
        ['chorus', chorus],
      ] as const) {
        const { report } = res
        expect(report.hasNaN, `${station} ${section} NaN`).toBe(false)
        expect(
          report.truePeak,
          `${station} ${section} truePeak`
        ).toBeLessThanOrEqual(-0.5)
        expect(
          report.subMonoCorr,
          `${station} ${section} subMonoCorr`
        ).toBeGreaterThanOrEqual(0.85)
        expect(
          report.loudness,
          `${station} ${section} loudness`
        ).toBeGreaterThan(-26)

        // Every active musical stem must be audible (no silent stems)
        for (const stem of report.stems) {
          if (stem.part === 'effects' || stem.noteCount === 0) continue
          expect(
            stem.rmsDb,
            `${station} ${section} ${stem.part} (${stem.profile}) silently buried`
          ).toBeGreaterThan(-42)
        }
      }

      const verseDrums = verse.report.stems.find((s) => s.part === 'drums')
      const chorusDrums = chorus.report.stems.find((s) => s.part === 'drums')
      if (verseDrums !== undefined && verseDrums.noteCount > 0) {
        expect(
          verseDrums.rmsDb,
          `${station} verse drums buried`
        ).toBeGreaterThan(-32)
        if (chorusDrums !== undefined && chorusDrums.noteCount > 0) {
          expect(
            chorusDrums.rmsDb - verseDrums.rmsDb,
            `${station} verse drums dropped too far vs chorus`
          ).toBeLessThanOrEqual(10)
        }
      }

      // Verse should not collapse relative to Chorus
      expect(
        chorus.report.loudness - verse.report.loudness,
        `${station} chorus-minus-verse loudness swing`
      ).toBeLessThanOrEqual(9)

      lines.push(
        `${station.padEnd(14)} verse=${verse.report.loudness.toFixed(1)} dB (drums=${verseDrums?.rmsDb.toFixed(1) ?? 'n/a'})  chorus=${chorus.report.loudness.toFixed(1)} dB (drums=${chorusDrums?.rmsDb.toFixed(1) ?? 'n/a'})`
      )
    }
    console.info(`\n[verse vs chorus contract]\n${lines.join('\n')}\n`)
  }, 60_000)

  it('audits WASM vs Web Audio loudness parity across representative synth presets', async () => {
    const rows: Array<{
      readonly profile: SynthName
      readonly part: CalibrationPart
      readonly wasmDb: number
      readonly webAudioDb: number
      readonly deltaDb: number
    }> = []

    for (const { profile, part } of PARITY_PRESETS) {
      const wasm = await measurePresetInMix({ profile, part, faderDb: 0 })
      const webAudioDb = await measureWebAudioPreset(profile, part)
      const deltaDb = Math.round((webAudioDb - wasm.rmsDb) * 10) / 10
      rows.push({
        profile,
        part,
        wasmDb: wasm.rmsDb,
        webAudioDb,
        deltaDb,
      })
      expect(wasm.hasNaN, `${profile} WASM NaN`).toBe(false)
      expect(Number.isFinite(webAudioDb), `${profile} Web Audio finite`).toBe(
        true
      )
      expect(webAudioDb, `${profile} Web Audio audible`).toBeGreaterThan(-45)
    }

    const table = rows
      .map(
        (r) =>
          `${r.profile.padEnd(18)} (${r.part.padEnd(6)}) WASM=${r.wasmDb.toFixed(1)} dB  WebAudio=${r.webAudioDb.toFixed(1)} dB  delta=${r.deltaDb >= 0 ? '+' : ''}${r.deltaDb.toFixed(1)} dB${Math.abs(r.deltaDb) > 3 ? '  [DRIFT > 3 dB]' : ''}`
      )
      .join('\n')
    console.info(`\n[WASM vs Web Audio parity audit]\n${table}\n`)

    // Guard against catastrophic divergence (> 12 dB) while reporting any > 3 dB drift
    for (const r of rows) {
      expect(
        Math.abs(r.deltaDb),
        `${r.profile} catastrophic WASM vs Web Audio divergence (${r.deltaDb} dB)`
      ).toBeLessThanOrEqual(12)
    }
  }, 60_000)
})
