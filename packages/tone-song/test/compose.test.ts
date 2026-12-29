import {
  type Clip,
  type ClipNote,
  DRUM_NOTES,
  type Part,
  PARTS,
} from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { readChord } from '../src/harmony/chord.js'
import { MODES, readKey } from '../src/harmony/key.js'
import {
  compose,
  countBars,
  makeLibrary,
  findMoods,
  type Item,
  type Layer,
  type Moods,
  type PatternPart,
  RANGES,
  readItems,
  type SectionMoods,
  type SongSheet,
} from '../src/index.js'
import { outrun, sampleSheet } from './fixtures/song.js'

const CALM: Moods = {
  energy: 0.5,
  density: 1,
  tension: 0,
  brightness: 0.5,
  space: 0.5,
  variation: 0,
}

/** One layer for each part, with all patterns that there are for it. */
function layersOf(
  items: readonly Item[],
  bars: Partial<Record<PatternPart, Layer['bars']>>
): Partial<Record<PatternPart, Layer>> {
  const layers: Partial<Record<PatternPart, Layer>> = {}
  for (const item of items) {
    if (item.kind !== 'pattern') continue
    const { part, name } = item
    const heard = bars[part]
    layers[part] = {
      patterns: [...(layers[part]?.patterns ?? []), name],
      ...(heard ? { bars: heard } : {}),
    }
  }
  return layers
}

/** A sheet with one section, and a library with the patterns of a text. */
function song(
  patterns: string,
  {
    key = 'A minor',
    harmony = 'i',
    bars = 8,
    phrase = 8,
    moods = {},
    loop = false,
    layers = {},
  }: {
    key?: string
    harmony?: string
    bars?: number
    phrase?: number
    moods?: Partial<SectionMoods>
    loop?: boolean
    layers?: Partial<Record<PatternPart, Layer['bars']>>
  } = {}
) {
  const { items, problems } = readItems(patterns)
  expect(problems).toEqual([])
  const sheet: SongSheet = {
    kind: 'sheet',
    name: 'test-1',
    style: 'test',
    key,
    tempo: 100,
    seed: '1',
    phrase,
    ...(loop ? { loop: 'all' } : {}),
    sections: [
      {
        name: 'all',
        bars,
        harmony: harmony.split(' | ').map((bar) => bar.split(' ')),
        layers: layersOf(items, layers),
        moods: { ...CALM, ...moods },
      },
    ],
  }
  const library = makeLibrary(items)
  return (seed: string | number = 1, from = 0, to = bars) => {
    const clips = compose(sheet, library, seed, { from, to })
    return (part: Part) => clips.find((clip) => clip.part === part)?.notes ?? []
  }
}

const row = (part: string, label: string, steps: string, more = '') =>
  `pattern: ${part}-1\npart: ${part}\n${more}\nbar 1\n${label} ${steps}\n`

/** Notes as `step:note`, with the length if it is not 1. */
const brief = (notes: ClipNote[]) =>
  notes
    .map((n) => `${n.step}:${n.note}${n.length === 1 ? '' : `/${n.length}`}`)
    .join(' ')

const total = countBars(sampleSheet)
const wholeSong = (seed: string | number = 1) =>
  compose(sampleSheet, outrun, seed, { from: 0, to: total })

/** The notes that start in some bars, counted from the first of them. */
function cut(clips: Clip[], from: number, to: number): Clip[] {
  return clips.flatMap(({ part, notes }) => {
    const inside = notes
      .filter(({ step }) => step >= from * 16 && step < to * 16)
      .map((note) => ({ ...note, step: note.step - from * 16 }))
    return inside.length > 0 ? [{ part, bars: to - from, notes: inside }] : []
  })
}

describe('the same input', () => {
  it('gives the same notes', () => {
    expect(wholeSong('a')).toEqual(wholeSong('a'))
    expect(wholeSong(7)).toEqual(wholeSong('7'))
  })

  it('gives the same notes for some bars as for the whole song', () => {
    const whole = wholeSong()
    for (const [from, to] of [
      [0, 1],
      [4, 6],
      [7, 9],
      [23, 25],
      [30, 44],
      [55, 64],
    ] as const) {
      expect(compose(sampleSheet, outrun, 1, { from, to })).toEqual(
        cut(whole, from, to)
      )
    }
  })

  it('gives bars 100 to 104 without the hundred before', () => {
    const long = compose(sampleSheet, outrun, 1, { from: 0, to: 120 })
    const short = compose(sampleSheet, outrun, 1, { from: 100, to: 104 })
    expect(short.length).toBeGreaterThan(0)
    expect(short).toEqual(cut(long, 100, 104))
  })

  // These numbers were written down once. If they change on another machine or in
  // another version of Node, songs that people keep would change as well.
  it('gives the notes that it gave when this test was written', () => {
    let sum = 0
    for (const { part, notes } of wholeSong(1984)) {
      for (const { step, length, note, loudness } of notes) {
        for (const value of [
          PARTS.indexOf(part),
          step,
          length * 2,
          note,
          loudness,
        ]) {
          sum = (Math.imul(sum, 31) + value) | 0
        }
      }
    }
    expect(sum).toMatchInlineSnapshot(`-1915075809`)
  })
})

describe('a sheet', () => {
  it('says which part plays when', () => {
    const partsIn = (from: number, to: number) =>
      compose(sampleSheet, outrun, 1, { from, to }).map((clip) => clip.part)
    expect(partsIn(0, 4)).toEqual(['chords', 'arp'])
    expect(partsIn(4, 7)).toEqual(['bass', 'chords', 'arp'])
    expect(partsIn(8, 12)).toEqual(['drums', 'bass', 'chords'])
    expect(partsIn(12, 24)).toEqual(['drums', 'bass', 'chords', 'arp'])
    expect(partsIn(24, 32)).toEqual(['drums', 'bass', 'chords', 'lead'])
  })

  it('ends after its last bar', () => {
    const { loop: _, ...once } = sampleSheet
    expect(compose(once, outrun, 1, { from: 64, to: 80 })).toEqual([])
  })

  it('goes on from its loop section', () => {
    const still = {
      ...sampleSheet,
      sections: sampleSheet.sections.map((section) => {
        const { fill: _, ...layers } = section.layers
        return { ...section, layers, moods: { ...section.moods, variation: 0 } }
      }),
    }
    const first = compose(still, outrun, 1, { from: 8, to: 64 })
    const second = compose(still, outrun, 1, { from: 64, to: 120 })
    expect(second).toEqual(first)
  })

  it('says what is missing in the library', () => {
    const empty = makeLibrary([])
    expect(() => compose(sampleSheet, empty, 1, { from: 0, to: 1 })).toThrow(
      'Section "intro": there is no progression "night-1" in the library'
    )
  })
})

describe('a pattern over a chord', () => {
  const arp = row('arp', 'notes', '1.3.5.7.8.......')

  it('plays the steps of the chord', () => {
    const notesOver = (harmony: string, key = 'C major') =>
      song(arp, { harmony, key })(1, 0, 1)('arp').map(({ note }) => note % 12)
    expect(notesOver('I')).toEqual([0, 4, 7, 0, 0])
    expect(notesOver('ii')).toEqual([2, 5, 9, 2, 2])
    expect(notesOver('V7')).toEqual([7, 11, 2, 5, 7])
    expect(notesOver('Imaj7')).toEqual([0, 4, 7, 11, 0])
    expect(notesOver('Vsus4')).toEqual([7, 0, 2, 7, 7])
    expect(notesOver('Isus2')).toEqual([0, 2, 7, 0, 0])
    expect(notesOver('viidim')).toEqual([11, 2, 5, 11, 11])
    expect(notesOver('I5')).toEqual([0, 7, 7, 0, 0])
  })

  it('fits every chord in every key, in the range of its part', () => {
    const tunes = ['bass', 'arp', 'lead'].map(
      (part) =>
        `pattern: ${part}-1\npart: ${part}\nbar 1\nnotes 1357924687531864\noctave .^v..^v^.v^.v.^.\n`
    )
    const chords = row('chords', 'chord', 'x---x---x---x---')
    const numerals =
      'I i II ii III iii IV iv V v VI vi VII I7 i7 Imaj7 i9 I9 Vsus4 isus2 I5 iv6 IVadd9 #ivdim Vaug V7'.split(
        ' '
      )
    const tonics = 'C C# Db D Eb E F F# G Ab A Bb B'.split(' ')
    for (const tonic of tonics) {
      for (const mode of MODES) {
        const name = `${tonic} ${mode}`
        const key = readKey(name)
        if (!key) throw new Error(name)
        for (const numeral of numerals) {
          const { chord } = readChord(numeral, key)
          if (!chord) continue
          const notesOf = song([...tunes, chords].join('\n'), {
            key: name,
            harmony: numeral,
            bars: 1,
          })()
          for (const part of ['bass', 'chords', 'arp', 'lead'] as const) {
            const { low, high } = RANGES[part]
            const pitches = notesOf(part).map(({ note }) => note)
            expect(pitches.length).toBeGreaterThan(0)
            expect(Math.min(...pitches)).toBeGreaterThanOrEqual(low)
            expect(Math.max(...pitches)).toBeLessThanOrEqual(high)

            // On a beat nothing is a half step above a note of the chord.
            const classes = chord.intervals.map((i) => (chord.root + i) % 12)
            for (const { step, note } of notesOf(part)) {
              if (step % 4 !== 0 || classes.includes(note % 12)) continue
              expect(classes).not.toContain((note + 11) % 12)
            }
          }
        }
      }
    }
  })

  it('moves a long note that rubs against the chord', () => {
    // F over C major is a half step above E.
    const lead = row('lead', 'notes', '4-------.4.5....', 'in: key\n')
    const notes = song(lead, { key: 'C major', harmony: 'I' })(1, 0, 1)('lead')
    expect(notes.map(({ note }) => note % 12)).toEqual([4, 5, 7])
  })

  it('stays the same over every chord in steps of the key', () => {
    const lead = row('lead', 'notes', '.1.3.5..........', 'in: key\n')
    const notes = song(lead, { harmony: 'i | VI | iv | VII' })(1, 0, 4)('lead')
    expect(notes.map(({ note }) => note)).toEqual([
      69, 72, 76, 69, 72, 76, 69, 72, 76, 69, 72, 76,
    ])
  })
})

describe('a held note', () => {
  const twoBars = (part: string, label: string, sign: string) =>
    `pattern: ${part}-1\npart: ${part}\nbar 1\n${label} ${sign}---------------\nbar 2\n${label} ----------------\n`

  it('goes on while the chord stays', () => {
    const notes = song(twoBars('bass', 'notes', '1'), { harmony: 'i | i' })
    expect(brief(notes(1, 0, 2)('bass'))).toBe('0:33/32')
  })

  it('starts again with the next chord', () => {
    const bass = song(twoBars('bass', 'notes', '1'), { harmony: 'i | VI' })
    expect(brief(bass(1, 0, 2)('bass'))).toBe('0:33/16 16:29/16')

    const chords = song(twoBars('chords', 'chord', 'x'), {
      harmony: 'i VII | VI',
    })
    const starts = chords(1, 0, 2)('chords').map((n) => `${n.step}/${n.length}`)
    expect([...new Set(starts)]).toEqual(['0/8', '8/8', '16/16'])
  })

  it('stays in a tune when it fits the next chord', () => {
    // E is in Am and in C. Over F it is the major seventh, and stays as well.
    const lead = song(twoBars('lead', 'notes', '5'), { harmony: 'i | VI' })
    expect(brief(lead(1, 0, 2)('lead'))).toBe('0:76/32')
    // F over Am rubs against E.
    const moved = song(twoBars('lead', 'notes', '1'), { harmony: 'VI | i' })
    expect(brief(moved(1, 0, 2)('lead'))).toBe('0:65/16 16:64/16')
  })
})

describe('a slide', () => {
  it('overlaps the next note, also the first of the next bar', () => {
    const bass = row('bass', 'notes', '1--~5---....8--~')
    const notes = song(bass, { bars: 2 })()('bass')
    expect(brief(notes)).toBe(
      '0:33/4.5 4:40/4 12:45/4.5 16:33/4.5 20:40/4 28:45/4'
    )
  })

  it('is the only time that two notes of a bass, arp or lead overlap', () => {
    const slides = wholeSong().flatMap(({ part, notes }) => {
      if (part === 'drums' || part === 'chords') return []
      return notes.flatMap((note, index) => {
        const next = notes[index + 1]
        return next && note.step + note.length > next.step
          ? [note.step + note.length - next.step]
          : []
      })
    })
    expect(new Set(slides)).toEqual(new Set([0.5]))
  })
})

describe('chords', () => {
  const pad = row('chords', 'chord', 'x---------------')

  it('move from one to the next in small steps', () => {
    for (const harmony of ['i | VI | III | VII', 'I | V | vi | IV']) {
      const key = harmony.startsWith('i') ? 'A minor' : 'C major'
      const notes = song(pad, { harmony, key, bars: 8 })()('chords')
      const voicings = [...Map.groupBy(notes, (n) => n.step).values()].map(
        (chord) => chord.map(({ note }) => note)
      )
      expect(voicings).toHaveLength(8)
      for (const [index, voicing] of voicings.entries()) {
        expect(voicing).toHaveLength(4)
        const next = voicings[index + 1]
        if (!next) continue
        for (const [voice, note] of voicing.entries()) {
          expect(Math.abs(note - (next[voice] ?? 0))).toBeLessThanOrEqual(4)
        }
      }
    }
  })

  it('get more notes with tension', () => {
    const classes = (tension: number) => {
      const notes = song(pad, { harmony: 'i', moods: { tension } })(1, 0, 1)
      return [...new Set(notes('chords').map(({ note }) => note % 12))].sort(
        (a, b) => a - b
      )
    }
    expect(classes(0.4)).toEqual([0, 4, 9])
    expect(classes(0.5)).toEqual([0, 4, 7, 9])
    expect(classes(0.75)).toEqual([0, 7, 9, 11])
  })
})

describe('moods', () => {
  const groove = `pattern: drums-1
part: drums
bar 1
kick    x... x... x... x..x
hat     x.xo x.xo x.xo x.xX
`

  it('density lets the notes in one after the other', () => {
    const steps = (density: number) =>
      song(groove, { moods: { density } })(
        1,
        0,
        1
      )('drums')
        .filter(({ note }) => note === DRUM_NOTES.hat)
        .map(({ step }) => step)
    // On the beat and loud ones, then eighths, then sixteenths, and soft ones last.
    expect(steps(0)).toEqual([0, 4, 8, 12, 15])
    expect(steps(0.1)).toEqual([0, 4, 8, 12, 14, 15])
    expect(steps(0.55)).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 15])
    expect(steps(0.99)).toEqual([0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15])

    const counts = Array.from({ length: 101 }, (_, i) => steps(i / 100).length)
    for (const [index, count] of counts.entries()) {
      const next = counts[index + 1] ?? count
      expect(next - count).toBeGreaterThanOrEqual(0)
      expect(next - count).toBeLessThanOrEqual(1)
    }
  })

  it('density plays the share of the notes that it says', () => {
    const arp = row('arp', 'notes', '1358135813581358')
    for (const density of [0, 0.25, 0.5, 0.75, 1]) {
      const notes = song(arp, { moods: { density } })(1, 0, 1)('arp')
      expect(notes).toHaveLength(4 + 12 * density)
    }
  })

  it('moves in a straight line through a section', () => {
    const arp = row('arp', 'notes', '1358135813581358')
    const play = (moods: Partial<SectionMoods>) =>
      song(arp, { bars: 16, phrase: 8, moods })()('arp')
    const rising = play({ density: { from: 0, to: 1 } })
    const counts = Array.from(
      { length: 16 },
      (_, bar) =>
        rising.filter(({ step }) => Math.floor(step / 16) === bar).length
    )
    expect(counts[0]).toBeLessThanOrEqual(5)
    expect(counts[15]).toBeGreaterThanOrEqual(15)
    for (const [bar, count] of counts.entries()) {
      expect((counts[bar + 1] ?? count) - count).toBeGreaterThanOrEqual(0)
      expect((counts[bar + 1] ?? count) - count).toBeLessThanOrEqual(2)
    }

    const louder = play({ energy: { from: 0, to: 1 } })
    expect(louder.map((n) => n.loudness)).toEqual(
      louder.map((n) => n.loudness).toSorted((a, b) => a - b)
    )
    expect(louder[0]?.loudness).toBe(70)
    expect(louder.at(-1)?.loudness).toBe(110)
  })

  it('gives the sound side every mood at every moment', () => {
    expect(findMoods(sampleSheet, 0)).toEqual({
      energy: 0.2,
      density: 0.4,
      tension: 0.2,
      brightness: 0.2,
      space: 0.8,
      variation: 0.1,
    })
    expect(findMoods(sampleSheet, 4)?.energy).toBeCloseTo(0.35)
    expect(findMoods(sampleSheet, 4.5)?.energy).toBeCloseTo(0.36875)
    expect(findMoods(sampleSheet, 7.999)?.energy).toBeCloseTo(0.5, 3)
    expect(findMoods(sampleSheet, 64)).toEqual(findMoods(sampleSheet, 8))
    const { loop: _, ...once } = sampleSheet
    expect(findMoods(once, 64)).toBeUndefined()
  })

  it('tension that rises brings the sevenths in on the way', () => {
    const pad = row('chords', 'chord', 'x---------------')
    const notes = song(pad, {
      harmony: 'i | VI | III | VII',
      moods: { tension: { from: 0.2, to: 0.8 } },
    })()('chords')
    const sizes = [...Map.groupBy(notes, (n) => n.step).values()].map(
      (chord) => new Set(chord.map(({ note }) => note % 12)).size
    )
    expect(sizes).toEqual([3, 3, 3, 3, 4, 4, 4, 4])
  })

  it('density leaves the lead alone', () => {
    const lead = row('lead', 'notes', '1.35.35..1......')
    const count = (density: number) =>
      song(lead, { moods: { density } })(1, 0, 1)('lead').length
    expect(count(0)).toBe(count(1))
  })

  it('energy changes only how loud the notes are', () => {
    const play = (energy: number) =>
      song(groove, { moods: { energy } })(1, 0, 1)('drums')
    const loudness = (energy: number) =>
      [...new Set(play(energy).map((n) => n.loudness))].sort((a, b) => a - b)
    expect(loudness(0.5)).toEqual([50, 90, 120])
    expect(loudness(0)).toEqual([30, 70, 100])
    expect(loudness(1)).toEqual([70, 110, 127])
    const silent = (notes: ClipNote[]) =>
      notes.map((note) => ({ ...note, loudness: 0 }))
    expect(silent(play(1))).toEqual(silent(play(0)))
  })

  it('brightness and space change nothing here', () => {
    const with_ = (moods: Partial<Moods>) =>
      compose(
        {
          ...sampleSheet,
          sections: sampleSheet.sections.map((section) => ({
            ...section,
            moods: { ...section.moods, ...moods },
          })),
        },
        outrun,
        1,
        { from: 0, to: total }
      )
    expect(with_({ brightness: 1, space: 0 })).toEqual(
      with_({ brightness: 0, space: 1 })
    )
  })

  const all = `${groove}
pattern: bass-1
part: bass
bar 1
notes 1.11 1.11 1.11 1.11

pattern: arp-1
part: arp
bar 1
notes 1358 1358 1358 1358
`

  it('variation 0 repeats exactly, in every take', () => {
    const play = song(all, { moods: { variation: 0 } })
    for (const part of ['drums', 'bass', 'arp'] as const) {
      const first = play(1, 0, 1)(part)
      for (let bar = 0; bar < 8; bar++) {
        expect(play(`take ${bar}`, bar, bar + 1)(part)).toEqual(first)
      }
    }
  })

  it('variation changes only the second half of a repeat', () => {
    const play = song(all, { bars: 32, moods: { variation: 1 } })
    const still = song(all, { bars: 32 })
    const pitches = (notes: ClipNote[]) =>
      notes.map(({ step, length, note }) => `${step}/${length}/${note}`)
    for (const part of ['drums', 'bass', 'arp'] as const) {
      const [varied, written] = [play(3)(part), still(3)(part)]
      expect(varied).not.toEqual(written)
      for (const { step, ...note } of written) {
        const isFirst = step % 128 < 16
        const isLate = step % 16 >= 8
        if (isLate && !isFirst) continue
        const same = varied.filter((n) => n.step === step)
        expect(same.map(({ note: n }) => n)).toContain(note.note)
      }
      expect(pitches(varied.filter(({ step }) => step % 128 < 16))).toEqual(
        pitches(written.filter(({ step }) => step % 128 < 16))
      )
    }
  })

  it('variation never touches the kick', () => {
    const kicks = (variation: number) =>
      song(all, { bars: 32, moods: { variation } })()('drums')
        .filter(({ note }) => note === DRUM_NOTES.kick)
        .map(({ step }) => step)
    expect(kicks(1)).toEqual(kicks(0))
  })

  it('variation says how many of the repeats change', () => {
    const share = (variation: number): number => {
      const bars = 256
      const split = (notes: ClipNote[]) =>
        Array.from({ length: bars }, (_, bar) =>
          brief(
            notes
              .filter(({ step }) => Math.floor(step / 16) === bar)
              .map((n) => ({ ...n, step: n.step % 16 }))
          )
        )
      const written = split(song(all, { bars })()('arp'))
      const varied = split(song(all, { bars, moods: { variation } })()('arp'))
      const repeats = varied.filter((_, bar) => bar % 8 !== 0)
      const changed = varied.filter((bar, index) => bar !== written[index])
      return changed.length / repeats.length
    }
    expect(share(0)).toBe(0)
    expect(share(0.3)).toBeGreaterThan(0.4)
    expect(share(0.3)).toBeLessThan(0.62)
    expect(share(1)).toBe(1)
  })

  it('variation changes a pattern as long as a phrase the second time', () => {
    const lead = `pattern: lead-1
part: lead
in: key
bar 1
notes 3---5---1-------
bar 2
notes 5---4-3-2-------
`
    const play = song(lead, { bars: 4, phrase: 2, moods: { variation: 1 } })
    const still = song(lead, { bars: 4, phrase: 2 })
    expect(play(1, 0, 3)('lead')).toEqual(still(1, 0, 3)('lead'))
    expect(play(1, 3, 4)('lead')).not.toEqual(still(1, 3, 4)('lead'))
  })
})

describe('another seed', () => {
  const withVariation = (variation: number): SongSheet => ({
    ...sampleSheet,
    sections: sampleSheet.sections.map((section) => ({
      ...section,
      moods: { ...section.moods, variation },
    })),
  })
  const list = (sheet: SongSheet, seed: number, parts: readonly Part[]) =>
    compose(sheet, outrun, seed, { from: 0, to: total })
      .filter(({ part }) => parts.includes(part))
      .flatMap(({ part, notes }) =>
        notes.map((n) => `${part} ${n.step} ${n.note}`)
      )

  it('is another take of the same song', () => {
    const shares = Array.from({ length: 20 }, (_, seed) => {
      const first = new Set(list(withVariation(0.3), seed, PARTS))
      const second = list(withVariation(0.3), seed + 100, PARTS)
      return second.filter((note) => first.has(note)).length / second.length
    })
    const average =
      shares.reduce((sum, share) => sum + share, 0) / shares.length
    expect(average).toBeGreaterThan(0.65)
    expect(average).toBeLessThan(0.85)
    expect(Math.max(...shares)).toBeLessThan(0.9)
  })

  it('changes only the fills when nothing varies', () => {
    const tunes = ['bass', 'chords', 'arp', 'lead'] as const
    const still = withVariation(0)
    expect(list(still, 1, tunes)).toEqual(list(still, 2, tunes))
    const drums = new Set(
      Array.from({ length: 8 }, (_, seed) =>
        list(still, seed, ['drums']).join()
      )
    )
    expect(drums.size).toBeGreaterThan(2)
  })

  it('plays the chords in other inversions', () => {
    const pad = row('chords', 'chord', 'x---------------')
    const firsts = Array.from({ length: 20 }, (_, seed) =>
      song(pad, { moods: { variation: 0.5 } })(
        seed,
        0,
        1
      )('chords')
        .map(({ note }) => note)
        .join()
    )
    expect(new Set(firsts).size).toBe(3)
  })
})

describe('a change', () => {
  const drums = (sheet: SongSheet) =>
    compose(sheet, outrun, 1, { from: 0, to: total }).find(
      (clip) => clip.part === 'drums'
    )

  it('in one part leaves the others as they were', () => {
    const changed = {
      ...sampleSheet,
      sections: sampleSheet.sections.map((section) => ({
        ...section,
        layers: { ...section.layers, bass: { patterns: ['octaves-1'] } },
      })),
    }
    expect(drums(changed)).toEqual(drums(sampleSheet))
  })

  it('in one section leaves the others as they were', () => {
    const [intro, ...others] = sampleSheet.sections
    if (!intro) throw new Error('no sections')
    const longer = {
      ...sampleSheet,
      sections: [{ ...intro, bars: 16 }, ...others],
    }
    expect(compose(longer, outrun, 1, { from: 17, to: 72 })).toEqual(
      compose(sampleSheet, outrun, 1, { from: 9, to: 64 })
    )
  })
})

describe('a fill', () => {
  const patterns = `pattern: drums-1
part: drums
bar 1
kick x...x...x...x...
hat  ..x...x...x...x.

pattern: fill-1
part: fill
lands: crash
bar 1
snare ..........x.xxXX
`
  const voices = (notes: ClipNote[], voice: keyof typeof DRUM_NOTES) =>
    notes.filter((n) => n.note === DRUM_NOTES[voice]).map((n) => n.step)

  it('takes over at the end of each phrase, and lands on the next beat', () => {
    const play = song(patterns, { bars: 12, phrase: 4 })
    const notes = play()('drums')
    expect(voices(notes, 'snare')).toEqual(
      [3, 7, 11].flatMap((bar) => [10, 12, 13, 14, 15].map((s) => bar * 16 + s))
    )
    expect(voices(notes, 'crash')).toEqual([64, 128])
    expect(voices(play(1, 3, 4)('drums'), 'kick')).toEqual([0, 4, 8])
    expect(voices(play(1, 3, 4)('drums'), 'hat')).toEqual([2, 6])
  })

  it('also ends a section that is shorter than a phrase', () => {
    const notes = song(patterns, { bars: 4, phrase: 8 })()('drums')
    expect(voices(notes, 'snare')[0]).toBe(3 * 16 + 10)
  })

  it('lands in the first bar after a loop', () => {
    const play = song(patterns, { bars: 4, phrase: 4, loop: true })
    expect(voices(play(1, 0, 1)('drums'), 'crash')).toEqual([])
    expect(voices(play(1, 4, 5)('drums'), 'crash')).toEqual([0])
  })

  it('is not the same twice in a row, when there are several', () => {
    const fills = ['kick', 'rim', 'clap']
      .map(
        (voice, i) =>
          `pattern: fill-${i + 1}\npart: fill\nbar 1\n${voice} ............X...\n`
      )
      .join('\n')
    const all = `${patterns.split('\n\n')[0]}\n\n${fills}`
    const seen = new Set<string>()
    for (let seed = 0; seed < 10; seed++) {
      const notes = song(all, { bars: 64, phrase: 4 })(seed)('drums')
      const ends = notes
        .filter(({ step }) => step % 64 === 60)
        .map(({ note }) => note)
      expect(ends).toHaveLength(16)
      for (const [index, note] of ends.entries()) {
        expect(note).not.toBe(ends[index + 1])
      }
      seen.add(ends.join())
    }
    expect(seen.size).toBe(10)
  })

  it('plays only where its bars have the end of a phrase', () => {
    const play = song(patterns, {
      bars: 16,
      phrase: 4,
      layers: { fill: { from: 4, to: 8 } },
    })
    const bars = voices(play()('drums'), 'snare').map((s) => Math.floor(s / 16))
    expect(new Set(bars)).toEqual(new Set([7]))
  })
})

describe('a layer with bars', () => {
  const bass = `pattern: bass-1
part: bass
bar 1
notes 1---------------
bar 2
notes ------------5---
`
  it('comes in and goes out', () => {
    const play = song(row('bass', 'notes', '1.1.1.1.1.1.1.1.'), {
      layers: { bass: { from: 2, to: 5 } },
    })
    const bars = play()('bass').map(({ step }) => Math.floor(step / 16))
    expect([...new Set(bars)]).toEqual([2, 3, 4])
  })

  it('joins a held note where it is, and stops with its last bar', () => {
    const play = song(bass, { layers: { bass: { from: 1, to: 3 } } })
    expect(brief(play()('bass'))).toBe('16:33/12 28:40/4 32:33/16')
  })

  it('plays as written when it comes in', () => {
    const arp = row('arp', 'notes', '1358135813581358')
    for (let seed = 0; seed < 10; seed++) {
      const bars = { layers: { arp: { from: 3, to: 8 } } }
      const varied = song(arp, { ...bars, moods: { variation: 1 } })(seed)
      const still = song(arp, bars)(seed)
      const first = (notes: ClipNote[]) => notes.slice(0, 16)
      expect(first(varied('arp'))).toEqual(first(still('arp')))
    }
  })
})

describe('several patterns for a part', () => {
  const leads = ['1', '3', '5']
    .map(
      (digit, i) =>
        `pattern: lead-${i + 1}\npart: lead\nbar 1\nnotes ${digit}...............\n`
    )
    .join('\n')
  const digits = (variation: number, seed: number) =>
    song(leads, { bars: 16, phrase: 2, moods: { variation } })(seed)('lead')
      .filter(({ step }) => step % 32 === 0)
      .map(({ note }) => note)

  it('come in their order when nothing varies', () => {
    const [one = 0, two = 0, three = 0] = digits(0, 1)
    expect(new Set([one, two, three]).size).toBe(3)
    expect(digits(0, 2)).toEqual([one, two, three, one, two, three, one, two])
  })

  it('are picked by the seed otherwise, never the same twice in a row', () => {
    const takes = Array.from({ length: 10 }, (_, seed) => digits(0.2, seed))
    expect(new Set(takes.map((take) => take.join())).size).toBeGreaterThan(5)
    for (const take of takes) {
      for (const [index, note] of take.entries()) {
        expect(note).not.toBe(take[index + 1])
      }
    }
  })
})

describe('the way from one section to the next', () => {
  it('is as short for the voices as any other, also when the song loops', () => {
    for (let seed = 0; seed < 20; seed++) {
      const chords = compose(sampleSheet, outrun, seed, { from: 0, to: 124 })
        .find(({ part }) => part === 'chords')
        ?.notes.map(({ step, note }) => ({ step, note }))
      const voicings = [
        ...Map.groupBy(chords ?? [], ({ step }) => step).values(),
      ].map((notes) => notes.map(({ note }) => note))
      expect(voicings.length).toBeGreaterThan(124)
      for (const [index, voicing] of voicings.entries()) {
        expect(voicing).toHaveLength(4)
        const next = voicings[index + 1]
        for (const [voice, note] of voicing.entries()) {
          const move = Math.abs(note - (next?.[voice] ?? note))
          expect(move).toBeLessThanOrEqual(4)
        }
      }
    }
  })

  it('changes only the end of the section before', () => {
    const [first, second, ...others] = sampleSheet.sections
    if (!first || !second) throw new Error('no sections')
    const moved = {
      ...sampleSheet,
      sections: [first, { ...second, harmony: [['iv'], ['VII']] }, ...others],
    }
    expect(compose(moved, outrun, 1, { from: 0, to: 4 })).toEqual(
      compose(sampleSheet, outrun, 1, { from: 0, to: 4 })
    )
  })
})
