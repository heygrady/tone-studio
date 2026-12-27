import { type ClipNote, type Part, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { compose } from '../compose/compose.js'
import { findBar } from '../compose/findBar.js'
import type { LOUDNESS } from '../compose/moods.js'
import { playLoudness } from '../compose/moods.js'
import { DRUM_NOTES, DRUM_VOICES } from '../drums.js'
import { countStep } from '../format/signs.js'
import { nameNote, readKey } from '../harmony/key.js'
import { layChords } from '../harmony/layChords.js'
import { moodAt } from '../moodAt.js'
import type { BarRange, Library, Seed, SongSheet } from '../types.js'

const LABEL = 9
const CELL = 4
const OFF_BEATS = ['', 'e', '+', 'a']

/** Fill the 16 cells of a bar with notes. */
function writeCells(
  label: string,
  notes: readonly ClipNote[],
  write: (note: ClipNote) => string
): string {
  const cells = Array.from({ length: STEPS_PER_BAR }, () => '.')
  for (const note of notes) {
    const start = note.step % STEPS_PER_BAR
    cells[start] = write(note)
    const slides = note.length % 1 !== 0
    const end = start + Math.floor(note.length)
    for (let step = start + 1; step < Math.min(end, STEPS_PER_BAR); step++) {
      cells[step] = slides && step === end - 1 ? '~' : '-'
    }
  }
  return (
    label.padEnd(LABEL) + cells.map((cell) => cell.padEnd(CELL)).join('')
  ).trimEnd()
}

/** The sign that a note of this loudness had in its pattern. */
function writeHit(loudness: number, energy: number): string {
  const off = (mark: keyof typeof LOUDNESS): number =>
    Math.abs(playLoudness(mark, energy) - loudness)
  if (off('loud') < off('normal')) return 'X'
  return off('soft') < off('normal') ? 'o' : 'x'
}

/**
 * Show the notes that are played in some bars, by their names, in the same grid as
 * a pattern.
 *
 * @param bars - Counted from 0, without the last one, as for `compose`
 */
export function showBars(
  sheet: SongSheet,
  library: Library,
  seed: Seed,
  bars: BarRange
): string {
  const key = readKey(sheet.key)
  if (!key) throw new Error(`"${sheet.key}" is not a key such as "A minor"`)
  const name = (note: number): string => nameNote(note, key)
  const blocks: string[] = []

  for (let bar = bars.from; bar < bars.to; bar++) {
    const spot = findBar(sheet, bar)
    if (!spot) break
    const { section } = spot
    const hit = ({ step, loudness }: ClipNote): string =>
      writeHit(
        loudness,
        moodAt(section, 'energy', spot.bar + step / STEPS_PER_BAR)
      )
    const clips = compose(sheet, library, seed, { from: bar, to: bar + 1 })
    const notesOf = (part: Part): ClipNote[] =>
      clips.find((clip) => clip.part === part)?.notes ?? []

    const start = spot.bar * STEPS_PER_BAR
    const chords = layChords(section, key, library)
      .filter((span) => span.from < start + STEPS_PER_BAR && span.to > start)
      .map((span) => span.chord.name)
    const count = Array.from({ length: STEPS_PER_BAR }, (_, step) =>
      (OFF_BEATS[step % 4] || String(step / 4 + 1)).padEnd(CELL)
    )
    const lines = [
      `bar ${bar + 1}   ${section.name}, its bar ${spot.bar + 1}   ${chords.join(' ')}`,
      'count'.padEnd(LABEL) + count.join('').trimEnd(),
    ]

    for (const voice of DRUM_VOICES) {
      const hits = notesOf('drums').filter((n) => n.note === DRUM_NOTES[voice])
      if (hits.length === 0) continue
      lines.push(writeCells(voice, hits, hit))
    }
    for (const part of ['bass', 'arp', 'lead'] as const) {
      const notes = notesOf(part)
      if (notes.length === 0) continue
      lines.push(writeCells(part, notes, (n) => name(n.note)))
    }

    const played = notesOf('chords')
    if (played.length > 0) {
      const strikes = Map.groupBy(played, (note) => note.step)
      const tops = [...strikes.values()].flatMap((notes) => notes.slice(0, 1))
      lines.push(writeCells('chords', tops, hit))
      let last = ''
      for (const [step, notes] of strikes) {
        const names = notes.map(({ note }) => name(note)).join(' ')
        if (names === last) continue
        last = names
        lines.push(`${''.padEnd(LABEL)}${countStep(step)}: ${names}`)
      }
    }
    blocks.push(lines.join('\n'))
  }
  return blocks.length === 0 ? '' : `${blocks.join('\n\n')}\n`
}
