import { type Clip, DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { humanizeClips } from '../src/compose/humanize.js'
import { compose, startSong } from '../src/index.js'
import { outrun, sampleSheet } from './fixtures/song.js'

describe('groove humanization', () => {
  it('leaves notes untouched when omitted or all zeros', () => {
    const plain = compose(sampleSheet, outrun, 'h', { from: 8, to: 16 })
    const zero = compose(
      sampleSheet,
      outrun,
      'h',
      { from: 8, to: 16 },
      { humanize: { timing: 0, velocity: 0, swing: 0 } }
    )
    expect(zero).toEqual(plain)
  })

  it('keeps downbeat kick and bass locked while swinging odd-16ths across the whole band', () => {
    const plain = compose(sampleSheet, outrun, 'h', { from: 8, to: 24 })
    const human = compose(
      sampleSheet,
      outrun,
      'h',
      { from: 8, to: 24 },
      { humanize: { timing: 0.03, velocity: 6, swing: 0.12 } }
    )

    const evenSteps = (steps: readonly number[] | undefined) =>
      (steps ?? []).filter((step) => Math.round(step) % 2 === 0)
    const kickSteps = (clips: typeof plain) =>
      clips
        .find((c) => c.part === 'drums')
        ?.notes.filter((n) => n.note === DRUM_NOTES.kick)
        .map((n) => n.step)
    const bassSteps = (clips: typeof plain) =>
      clips.find((c) => c.part === 'bass')?.notes.map((n) => n.step)
    const hatSteps = (clips: typeof plain) =>
      clips
        .find((c) => c.part === 'drums')
        ?.notes.filter((n) => n.note === DRUM_NOTES.hat)
        .map((n) => n.step)

    // Even-16th downbeat kicks and bass stay dead-locked (zero micro-jitter).
    expect(evenSteps(kickSteps(human))).toEqual(evenSteps(kickSteps(plain)))
    expect(evenSteps(bassSteps(human))).toEqual(evenSteps(bassSteps(plain)))
    expect(hatSteps(human)).not.toEqual(hatSteps(plain))

    for (const clip of human) {
      for (const note of clip.notes) {
        expect(note.step).toBeGreaterThanOrEqual(0)
        expect(note.loudness).toBeGreaterThanOrEqual(1)
        expect(note.loudness).toBeLessThanOrEqual(127)
      }
    }
  })

  it('is deterministic through startSong options', () => {
    const run = () =>
      startSong([sampleSheet], outrun, 'seed-h', {
        humanize: { timing: 0.025, velocity: 5, swing: 0.08 },
      }).compose({ from: 8, to: 16 })
    expect(run()).toEqual(run())
  })

  it('clamps steps within the rolling chunk and trims jitter-induced overlaps', () => {
    const arp: Clip = {
      part: 'arp',
      bars: 1,
      notes: Array.from({ length: 16 }, (_, step) => ({
        step,
        length: 1,
        note: 60 + (step % 4),
        loudness: 90,
      })),
    }
    const lead: Clip = {
      part: 'lead',
      bars: 1,
      notes: [
        { step: 0, length: 4, note: 69, loudness: 100 },
        { step: 4, length: 4, note: 69, loudness: 100 },
        { step: 15.9, length: 0.1, note: 72, loudness: 100 },
      ],
    }

    const out = humanizeClips(
      [arp, lead],
      { timing: 0.25, velocity: 4, swing: 0.2 },
      'overlap-guard',
      0
    )

    for (const clip of out) {
      const maxStep = clip.bars * 16 - 0.05
      for (let i = 0; i < clip.notes.length; i++) {
        const cur = clip.notes[i]
        const next = clip.notes[i + 1]
        if (!cur) continue
        expect(cur.step).toBeGreaterThanOrEqual(0)
        expect(cur.step).toBeLessThanOrEqual(maxStep)
        if (next && (clip.part === 'arp' || cur.note === next.note)) {
          expect(cur.step + cur.length).toBeLessThanOrEqual(
            next.step - 0.01 + 1e-6
          )
        }
      }
    }
  })
})
