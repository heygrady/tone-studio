import type { Clip, ClipNote, Part } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  compose,
  countBars,
  findMoods,
  MOODS,
  type SongSheet,
  startSong,
} from '../src/index.js'
import { outrun, sampleSheet } from './fixtures/song.js'

const { loop: _, ...withoutLoop } = sampleSheet
const total = countBars(sampleSheet)

/** The same song a fourth higher and a little faster, to go on with. */
const second: SongSheet = {
  ...sampleSheet,
  name: 'second',
  key: 'D minor',
  tempo: sampleSheet.tempo + 4,
}

const phrase = (index: number) => ({ from: index * 4, to: index * 4 + 4 })

const notesOf = (clips: Clip[], part: Part): ClipNote[] =>
  clips.find((clip) => clip.part === part)?.notes ?? []

describe('a song that never ends', () => {
  it('plays the sheet as compose does, also after it has looped', () => {
    const song = startSong([sampleSheet], outrun, 'a')

    for (let index = 0; index < total; index++) {
      expect(song.compose(phrase(index))).toEqual(
        compose(sampleSheet, outrun, 'a', phrase(index))
      )
    }
  })

  it('has notes after ten hours', () => {
    const song = startSong([sampleSheet], outrun, 'a')

    expect(song.compose({ from: 20_000, to: 20_016 })).not.toEqual([])
  })

  it('starts a sheet without a loop again', () => {
    const song = startSong([withoutLoop], outrun, 'a')

    expect(song.findMoods(total)).toEqual(findMoods(withoutLoop, 0))
    expect(
      song.compose({ from: total, to: total + 16 }).length
    ).toBeGreaterThan(0)
  })

  it('is a new take in each round', () => {
    const song = startSong([withoutLoop], outrun, 'a')
    const rounds = Array.from({ length: 5 }, (__, round) =>
      JSON.stringify(
        song.compose({ from: round * total, to: (round + 1) * total })
      )
    )

    expect(new Set(rounds).size).toBe(rounds.length)
  })

  it('gives the same bars again, when somebody asks twice', () => {
    const song = startSong([sampleSheet, second], outrun, 'a')
    const [early, late] = [{ from: 30, to: 40 }, phrase(90)]
    const first = song.compose(early)
    song.compose(late)

    expect(song.compose(early)).toEqual(first)
    expect(
      startSong([sampleSheet, second], outrun, 'a').compose(early)
    ).toEqual(first)
  })

  it('can be worked out in a worker', () => {
    const [sheets, library] = structuredClone([[sampleSheet], outrun] as const)
    const clips = startSong(sheets, library, 'a').compose(phrase(3))

    expect(structuredClone(clips)).toEqual(
      startSong([sampleSheet], outrun, 'a').compose(phrase(3))
    )
  })

  it('says at the start what is missing', () => {
    const [section] = sampleSheet.sections
    if (!section) throw new Error('no section')
    const last = { ...section, layers: { arp: { patterns: ['nothing'] } } }
    const broken = {
      ...sampleSheet,
      sections: [...sampleSheet.sections, last],
    }

    expect(() => startSong([broken], outrun, 'a')).toThrow(
      'there is no pattern "nothing" for arp in the library'
    )
    expect(() => startSong([], outrun, 'a')).toThrow('at least one sheet')
  })
})

describe('several sheets', () => {
  const song = startSong([sampleSheet, second], outrun, 'a')

  it('are played one after the other, each in its key and tempo', () => {
    expect(song.findTempo(total - 1)).toBe(sampleSheet.tempo)
    expect(song.findTempo(total)).toBe(second.tempo)
    expect(song.findTempo(2 * total)).toBe(sampleSheet.tempo)

    const roots = (at: number) =>
      song
        .compose({ from: at, to: at + total })
        .filter(({ part }) => part === 'bass')
        .flatMap(({ notes }) => notes.map(({ note }) => note % 12))
    // B natural is in A minor and not in D minor, and Bb the other way round.
    expect(roots(0)).not.toContain(10)
    expect(roots(total)).not.toContain(11)
  })

  it('go on from their loop section once they were heard', () => {
    const start = sampleSheet.sections.findIndex(
      ({ name }) => name === sampleSheet.loop
    )
    const intro = countBars({
      ...sampleSheet,
      sections: sampleSheet.sections.slice(0, start),
    })

    expect(intro).toBeGreaterThan(0)
    expect(song.findMoods(2 * total)).toEqual(findMoods(sampleSheet, intro))
    expect(song.findMoods(2 * total + total - intro)).toEqual(
      findMoods(second, intro)
    )
  })

  it('lead over to each other in small steps', () => {
    const chords = song
      .compose({ from: total - 8, to: total + 16 })
      .find(({ part }) => part === 'chords')
    const strikes = [
      ...Map.groupBy(chords?.notes ?? [], ({ step }) => step).values(),
    ].map((notes) => notes.map(({ note }) => note).sort((a, b) => a - b))

    expect(strikes.length).toBeGreaterThan(2)
    for (const [index, notes] of strikes.entries()) {
      const next = strikes[index + 1]
      if (!next) break
      for (const [voice, note] of notes.entries()) {
        expect(Math.abs((next[voice] ?? note) - note)).toBeLessThanOrEqual(5)
      }
    }
  })
})

describe('moods from the game', () => {
  const start = () => startSong([sampleSheet], outrun, 'a')
  /** Bars in which all parts of the fixture play. */
  const full = sampleSheet.sections.findIndex(
    ({ layers }) => layers.arp && layers.drums && layers.chords
  )
  const from = countBars({
    ...sampleSheet,
    sections: sampleSheet.sections.slice(0, full),
  })
  const { phrase: length } = sampleSheet
  const bars = { from, to: from + length }

  it('take the place of what the sheet says', () => {
    const count = (density: number) =>
      notesOf(start().compose(bars, { density }), 'drums').length

    expect(count(1)).toBeGreaterThan(count(0))
  })

  it('count from the next phrase on', () => {
    const [plain, played] = [start(), start()]
    const [first, rest] = [
      { from, to: from + 1 },
      { from: from + 1, to: from + length },
    ]
    const next = { from: from + length, to: from + 2 * length }
    played.compose(first)

    // The phrase has begun, so it stays as it is.
    expect(played.compose(rest, { density: 0, energy: 1 })).toEqual(
      plain.compose(rest)
    )
    expect(played.compose(next, { density: 0, energy: 1 })).not.toEqual(
      plain.compose(next)
    )
  })

  it('leave the notes alone when they are those of the sheet', () => {
    const song = start()

    for (let index = 0; index < 8; index++) {
      const same = Object.fromEntries(
        MOODS.map((mood) => [mood, undefined])
      ) as Record<string, undefined>
      expect(song.compose(phrase(index), same as object)).toEqual(
        start().compose(phrase(index))
      )
    }
  })

  it('stay between 0 and 1, whatever the game sends', () => {
    expect(start().compose(bars, { density: 7, energy: -3 })).toEqual(
      start().compose(bars, { density: 1, energy: 0 })
    )
    expect(start().compose(bars, { density: Number.NaN })).toEqual(
      start().compose(bars)
    )
  })

  it('do not change what the sheet says about itself', () => {
    const song = start()
    song.compose(bars, { energy: 1, brightness: 1 })

    expect(song.findMoods(from)).toEqual(findMoods(sampleSheet, from))
  })
})
