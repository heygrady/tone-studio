import { describe, expect, it } from 'vite-plus/test'
import { createDj } from '../src/index.js'

const DISCO_FORMS = new Set(['disco-groove', 'french-filter', 'disco-anthem'])
const PROG_FORMS = new Set(['prog-suite', 'floyd-ballad', 'space-odyssey'])

describe('genre-native DJ forms with variableTrackLength', () => {
  it('generates french-disco tracks using Disco genre-native forms with variableTrackLength', () => {
    const dj = createDj({
      station: 'french-disco',
      seed: 'disco-forms-test',
      variableTrackLength: true,
    })

    const seenForms = new Set<string>()
    for (let i = 0; i < 6; i++) {
      const snap = dj.snapshot()
      expect(DISCO_FORMS.has(snap.current.form)).toBe(true)
      seenForms.add(snap.current.form)
      expect(snap.current.targetBars).toBeGreaterThanOrEqual(32)
      expect(snap.current.targetBars).toBeLessThanOrEqual(64)
      dj.skipNext()
    }
    expect(seenForms.size).toBeGreaterThanOrEqual(2)
  })

  it('generates space-prog tracks using Space-Prog genre-native forms with variableTrackLength', () => {
    const dj = createDj({
      station: 'space-prog',
      seed: 'prog-forms-test',
      variableTrackLength: true,
    })

    const seenForms = new Set<string>()
    for (let i = 0; i < 6; i++) {
      const snap = dj.snapshot()
      expect(PROG_FORMS.has(snap.current.form)).toBe(true)
      seenForms.add(snap.current.form)
      expect(snap.current.targetBars).toBeGreaterThanOrEqual(32)
      expect(snap.current.targetBars).toBeLessThanOrEqual(64)
      dj.skipNext()
    }
    expect(seenForms.size).toBeGreaterThanOrEqual(2)
  })
})
