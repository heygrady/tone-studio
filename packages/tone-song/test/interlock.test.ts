import { DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  compose,
  hocketArpAroundLead,
  interlockChordsUnderLead,
  KICK_BASS_BOOST,
  lockBassToKick,
  MELODY_CHORD_CLEARANCE,
  RANGES,
  startSong,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('structural interlocking', () => {
  it('transposes crowded chord notes beneath the active lead while staying above bass', () => {
    const lead = [{ step: 0, length: 8, note: 64, loudness: 100 }]
    const chords = [
      { step: 0, length: 8, note: 72, loudness: 80 }, // above -> drop octave to 60 (>= 56)
      { step: 0, length: 8, note: 64, loudness: 80 }, // would drop to 52 (< bass ceiling 55) -> stay clear
      { step: 0, length: 8, note: 67, loudness: 80 }, // would drop to 55 (<= bass ceiling 55) -> stay clear
      { step: 8, length: 8, note: 72, loudness: 80 }, // lead finished -> untouched
    ]
    const result = interlockChordsUnderLead(chords, lead)
    expect(result.map((c) => c.note)).toEqual([60, 64, 67, 72])
    expect(result[0]?.note).toBeLessThanOrEqual(64 - MELODY_CHORD_CLEARANCE)
    expect(result[0]?.note).toBeGreaterThan(RANGES.bass.high)
  })

  it('keeps arp flowing around lead, dropping <=2st rubs and ducking <=7st proximity', () => {
    const lead = [
      { step: 0, length: 4, note: 69, loudness: 100 },
      { step: 8, length: 4, note: 72, loudness: 100 },
    ]
    const arp = [
      { step: 0, length: 1, note: 68, loudness: 90 }, // 1st rub on onset -> drop
      { step: 2, length: 1, note: 64, loudness: 90 }, // 5st active -> duck
      { step: 8, length: 1, note: 60, loudness: 90 }, // 12st distant -> keep full
      { step: 10, length: 1, note: 67, loudness: 90 }, // 5st active -> duck
    ]
    const result = hocketArpAroundLead(arp, lead)
    expect(result.map((n) => n.step)).toEqual([2, 8, 10])
    expect(result[0]?.loudness).toBe(Math.round(90 * 0.72))
    expect(result[1]?.loudness).toBe(90)
    expect(result[2]?.loudness).toBe(Math.round(90 * 0.72))
  })

  it('boosts bass unison hits with kick and trims overlapping tails', () => {
    const drums = [
      { step: 0, length: 1, note: DRUM_NOTES.kick, loudness: 110 },
      { step: 4, length: 1, note: DRUM_NOTES.kick, loudness: 110 },
    ]
    const bass = [
      { step: 0, length: 6, note: 33, loudness: 90 }, // unison boost + trim before step 4
      { step: 4, length: 4, note: 33, loudness: 90 }, // unison boost
      { step: 6, length: 2, note: 36, loudness: 80 }, // offbeat -> untouched
    ]
    expect(lockBassToKick(bass, drums)).toEqual([
      { step: 0, length: 4, note: 33, loudness: 90 + KICK_BASS_BOOST },
      { step: 4, length: 4, note: 33, loudness: 90 + KICK_BASS_BOOST },
      { step: 6, length: 2, note: 36, loudness: 80 },
    ])
  })

  it('eliminates lead-arp collisions and keeps determinism in compose and startSong', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'lock-1'
    )
    const clips = compose(
      sheet,
      outrun.library,
      sheet.seed,
      { from: 40, to: 56 },
      { interlock: true }
    )
    const leadNotes = clips.find((c) => c.part === 'lead')?.notes ?? []
    const arpNotes = clips.find((c) => c.part === 'arp')?.notes ?? []
    for (const arp of arpNotes) {
      for (const lead of leadNotes) {
        if (arp.step === lead.step) {
          expect(Math.abs(arp.note - lead.note)).toBeGreaterThan(2)
        }
      }
    }

    const run = () =>
      startSong([sheet], outrun.library, sheet.seed, {
        interlock: true,
      }).compose({ from: 40, to: 56 })
    expect(run()).toEqual(run())
  })
})
