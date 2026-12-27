import { DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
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

  it('keeps kick and bass dead-tight while humanizing hats and melodic parts', () => {
    const plain = compose(sampleSheet, outrun, 'h', { from: 8, to: 24 })
    const human = compose(
      sampleSheet,
      outrun,
      'h',
      { from: 8, to: 24 },
      { humanize: { timing: 0.03, velocity: 6, swing: 0.12 } }
    )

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

    expect(kickSteps(human)).toEqual(kickSteps(plain))
    expect(bassSteps(human)).toEqual(bassSteps(plain))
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
})
