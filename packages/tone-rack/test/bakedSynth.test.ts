import { renderChannels } from '@heygrady/tone-core/nodes'
import { describe, expect, it } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import {
  bakeMultisampleBank,
  createBakedSynth,
  createBakedSynthFromProfile,
} from '../src/createBakedSynth.js'
import { cinemaStrings } from '../src/profiles/cinemaStrings.js'

describe('multisample baked synth engine', () => {
  it('bakes non-silent NaN-free stereo reference notes with valid loop points', async () => {
    const bank = await bakeMultisampleBank(cinemaStrings, {
      minNote: 60,
      maxNote: 66,
      stepSemitones: 6,
      durationSec: 0.45,
      loopStartSec: 0.12,
      loopEndSec: 0.36,
      crossfadeSec: 0.04,
      unclampedCopies: 7,
    })

    expect(bank.notes.length).toBe(2)
    for (const entry of bank.notes) {
      expect(entry.loopStart).toBeGreaterThan(0)
      expect(entry.loopEnd).toBeGreaterThan(entry.loopStart)
      expect(entry.left.every((s) => Number.isFinite(s))).toBe(true)
      expect(entry.right.every((s) => Number.isFinite(s))).toBe(true)
      expect(peak(entry.left, 0.02, 0.35)).toBeGreaterThan(0.01)
      expect(peak(entry.right, 0.02, 0.35)).toBeGreaterThan(0.01)
    }
    bank.dispose()
  })

  it('plays chords, enforces maxVoices voice stealing, responds to tone & allNotesOff, and disposes cleanly', async () => {
    const bank = await bakeMultisampleBank(cinemaStrings, {
      minNote: 60,
      maxNote: 72,
      stepSemitones: 12,
      durationSec: 0.4,
      loopStartSec: 0.1,
      loopEndSec: 0.32,
      crossfadeSec: 0.03,
    })

    let peakVoices = 0
    let remainingAfterDispose = -1
    let activeSynth: ReturnType<typeof createBakedSynth> | undefined

    const [left, right] = await renderChannels(
      0.6,
      (speakers) => {
        const synth = createBakedSynth(bank, { maxVoices: 3, ensemble: 'juno' })
        activeSynth = synth
        synth.output.connect(speakers)
        synth.turn('tone', 0.75, 0.01)
        synth.turn('space', 0.6, 0.01)

        // Trigger 6 notes on a 3-voice pool to exercise stealing.
        for (const note of [60, 62, 64, 67, 69, 72]) {
          synth.play({
            kind: 'on',
            part: 'chords',
            note,
            at: 0.02,
            loudness: 100,
          })
          peakVoices = Math.max(peakVoices, synth.activeVoiceCount())
        }

        return () => {
          synth.dispose()
          remainingAfterDispose = synth.activeVoiceCount()
        }
      },
      {
        channels: 2,
        events: [[0.35, () => activeSynth?.allNotesOff(0.35)]],
      }
    )

    const l = left ?? new Float32Array()
    const r = right ?? new Float32Array()
    expect(l.every((s) => Number.isFinite(s))).toBe(true)
    expect(r.every((s) => Number.isFinite(s))).toBe(true)
    expect(peak(l, 0.03, 0.34)).toBeGreaterThan(0.01)
    // After allNotesOff(0.35) + 15ms fade, tail should decay below active sustain.
    expect(peak(l, 0.45, 0.59)).toBeLessThan(0.01)
    expect(peakVoices).toBeLessThanOrEqual(3)
    expect(remainingAfterDispose).toBe(0)
    bank.dispose()
  })

  it('supports createBakedSynthFromProfile convenience helper', async () => {
    let noteCount = 0
    await renderChannels(0.4, async () => {
      const { synth, bank } = await createBakedSynthFromProfile(cinemaStrings, {
        minNote: 60,
        maxNote: 60,
        durationSec: 0.35,
        loopStartSec: 0.08,
        loopEndSec: 0.28,
        crossfadeSec: 0.03,
        maxVoices: 4,
      })
      noteCount = bank.notes.length
      return () => {
        synth.dispose()
        bank.dispose()
      }
    })
    expect(noteCount).toBe(1)
  })
})
