import { join } from 'node:path'
import {
  type Clip,
  type ClipNote,
  DRUM_NOTES,
  type Part,
} from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { LIBRARY_FOLDER, readFolder } from '../src/files.js'
import { compose, countBars } from '../src/index.js'

/** What is played in the good and in the faulty version of a pair. */
function play(
  pair: string
): Record<'good' | 'fault', (part: Part) => ClipNote[]> {
  const read = (version: string) => {
    const path = join(LIBRARY_FOLDER, 'pairs', pair, `${version}.txt`)
    const { sheets, library, problems, files } = readFolder(path)
    const [sheet] = sheets
    if (!sheet || problems) throw new Error(problems || 'no sheet')
    expect(countBars(sheet)).toBe(8)
    const clips: Clip[] = compose(sheet, library, 1, { from: 0, to: 8 })
    const notesOf = (part: Part) =>
      clips.find((clip) => clip.part === part)?.notes ?? []
    return { notesOf, names: Object.keys(files) }
  }
  const [good, fault] = [read('good'), read('fault')]
  // Nothing in the text gives away which one it is.
  expect(fault.names).toEqual(good.names)
  return { good: good.notesOf, fault: fault.notesOf }
}

const isOn = (note: ClipNote, step: number): boolean =>
  step >= note.step && step < note.step + note.length

const steps = Array.from({ length: 8 * 16 }, (_, step) => step)

describe('a pair has one fault, and it can be measured', () => {
  it('clash: notes a half step beside the chord', () => {
    const { good, fault } = play('clash')
    const clashes = (notesOf: typeof good): number =>
      notesOf('arp').filter(({ step, note }) =>
        notesOf('chords').some(
          (chord) =>
            isOn(chord, step) &&
            [1, 11].includes(Math.abs(chord.note - note) % 12)
        )
      ).length
    expect(clashes(good)).toBe(0)
    expect(clashes(fault)).toBeGreaterThan(16)
  })

  it('kick-and-bass: the bass never starts with the kick', () => {
    const { good, fault } = play('kick-and-bass')
    const together = (notesOf: typeof good): number => {
      const kicks = notesOf('drums').filter((n) => n.note === DRUM_NOTES.kick)
      const starts = new Set(notesOf('bass').map(({ step }) => step))
      return kicks.filter(({ step }) => starts.has(step)).length / kicks.length
    }
    expect(together(good)).toBe(1)
    expect(together(fault)).toBe(0)
  })

  it('crowded: every part in every bar', () => {
    const { good, fault } = play('crowded')
    const partsIn = (notesOf: typeof good, bar: number): number =>
      (['drums', 'bass', 'chords', 'arp', 'lead'] as const).filter((part) =>
        notesOf(part).some(({ step }) => Math.floor(step / 16) === bar)
      ).length
    const bars = [0, 1, 2, 3, 4, 5, 6, 7]
    expect(bars.map((bar) => partsIn(good, bar))).toEqual([
      1, 1, 3, 3, 4, 4, 5, 5,
    ])
    expect(bars.map((bar) => partsIn(fault, bar))).toEqual(bars.map(() => 5))
  })

  it('no-rest: a melody without a gap', () => {
    const { good, fault } = play('no-rest')
    const silent = (notesOf: typeof good): number =>
      steps.filter((step) => !notesOf('lead').some((note) => isOn(note, step)))
        .length / steps.length
    expect(silent(good)).toBeGreaterThanOrEqual(0.25)
    expect(silent(fault)).toBe(0)
  })
})
