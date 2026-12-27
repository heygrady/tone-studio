import { type Clip, type ClipNote, type Part, PARTS } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { readChord } from '../src/harmony/chord.js'
import { MODES, readKey } from '../src/harmony/key.js'
import {
  compose,
  countBars,
  DRUM_NOTES,
  makeLibrary,
  type Moods,
  RANGES,
  readItems,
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
  }: {
    key?: string
    harmony?: string
    bars?: number
    phrase?: number
    moods?: Partial<Moods>
    loop?: boolean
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
        patterns: Object.fromEntries(
          items.flatMap((item) =>
            item.kind === 'pattern' ? [[item.part, item.name]] : []
          )
        ),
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
    const endless = { ...sampleSheet, loop: 'drive' }
    const long = compose(endless, outrun, 1, { from: 0, to: 120 })
    const short = compose(endless, outrun, 1, { from: 100, to: 104 })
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
    expect(sum).toMatchInlineSnapshot(`1439230573`)
  })
})

describe('a sheet', () => {
  it('says which part plays when', () => {
    const partsIn = (from: number, to: number) =>
      compose(sampleSheet, outrun, 1, { from, to }).map((clip) => clip.part)
    expect(partsIn(0, 7)).toEqual(['chords', 'arp'])
    expect(partsIn(8, 24)).toEqual(['drums', 'bass', 'chords', 'arp'])
    expect(partsIn(24, 32)).toEqual(['drums', 'bass', 'chords', 'lead'])
  })

  it('ends after its last bar', () => {
    expect(compose(sampleSheet, outrun, 1, { from: 64, to: 80 })).toEqual([])
  })

  it('goes on from its loop section', () => {
    const still = {
      ...sampleSheet,
      loop: 'drive',
      sections: sampleSheet.sections.map((section) => ({
        ...section,
        moods: { ...section.moods, variation: 0 },
      })),
    }
    const first = compose(still, outrun, 1, { from: 9, to: 64 })
    const second = compose(still, outrun, 1, { from: 65, to: 120 })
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

  it('density takes notes away in a fixed order', () => {
    const steps = (density: number) =>
      song(groove, { moods: { density } })(
        1,
        0,
        1
      )('drums')
        .filter(({ note }) => note === DRUM_NOTES.hat)
        .map(({ step }) => step)
    expect(steps(1)).toEqual([0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15])
    expect(steps(0.74)).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 15])
    expect(steps(0.24)).toEqual([0, 4, 8, 12, 15])
    expect(steps(0)).toEqual([0, 4, 8, 12, 15])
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

  it('variation leaves the first bar of a phrase and the beats alone', () => {
    const play = song(all, { bars: 32, moods: { variation: 1 } })
    const still = song(all, { bars: 32 })
    for (const part of ['drums', 'bass', 'arp'] as const) {
      for (let bar = 0; bar < 32; bar += 8) {
        expect(play(3, bar, bar + 1)(part)).toEqual(
          still(3, bar, bar + 1)(part)
        )
      }
      const onBeat = (notes: ClipNote[]) =>
        notes.filter(({ step }) => step % 4 === 0)
      expect(onBeat(play(3)(part))).toEqual(onBeat(still(3)(part)))
      expect(play(3)(part)).not.toEqual(still(3)(part))
    }
  })

  it('more variation changes more', () => {
    const changed = (variation: number) => {
      const before = new Set(
        song(all, { bars: 32 })()('arp').map((n) => `${n.step}:${n.note}`)
      )
      return song(all, { bars: 32, moods: { variation } })()('arp').filter(
        (n) => !before.has(`${n.step}:${n.note}`)
      ).length
    }
    expect(changed(0.2)).toBeGreaterThan(0)
    expect(changed(0.5)).toBeGreaterThan(changed(0.2))
    expect(changed(1)).toBeGreaterThan(changed(0.5))
  })
})

describe('another seed', () => {
  it('is another take of the same song', () => {
    const [one, two] = [wholeSong(1), wholeSong(2)]
    const list = (clips: Clip[]) =>
      clips.flatMap(({ part, notes }) =>
        notes.map((n) => `${part} ${n.step} ${n.note}`)
      )
    const first = new Set(list(one))
    const second = list(two)
    const shared = second.filter((note) => first.has(note)).length
    expect(shared / second.length).toBeGreaterThan(0.85)
    expect(shared / second.length).toBeLessThan(0.99)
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
        patterns: { ...section.patterns, bass: 'octaves-1' },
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
})
