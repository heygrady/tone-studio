import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import { ROWS } from '../src/format/signs.js'
import {
  type Item,
  makeLibrary,
  OUTRUN_TEXT,
  outrun,
  type Pattern,
  type PatternBar,
  readItems,
  SAMPLE_TEXT,
  sampleSheet,
  writeItem,
  writeItems,
} from '../src/index.js'

/** Read a text that has to be right. */
function read(text: string): Item[] {
  const { items, problems } = readItems(text)
  expect(problems).toEqual([])
  return items
}

/** A pattern with any signs that make sense. */
function drawPattern(rng: Rng, index: number): Pattern {
  const part = rng.pick([
    'drums',
    'fill',
    'bass',
    'chords',
    'arp',
    'lead',
  ] as const)
  const labels = Object.keys(ROWS[part])
  const voices =
    part === 'drums' || part === 'fill'
      ? labels.slice(0, rng.range(1, 6))
      : labels.slice(0, 1)
  const hits =
    part === 'bass' || part === 'arp' || part === 'lead' ? '123456789' : 'xXo'
  const bars = Array.from({ length: rng.range(1, 4) }, () => {
    const bar: PatternBar = {}
    for (const voice of voices) {
      let row = rng.pick(hits.split(''))
      while (row.length < 16) {
        const isOn = !row.endsWith('.')
        row += rng.pick([
          ...hits.split(''),
          '.',
          '.',
          ...(isOn ? ['-', '-'] : []),
        ])
      }
      bar[voice] = row
    }
    const notes = bar['notes']
    if (notes) {
      const mark = (signs: string[]) =>
        notes.replaceAll(/./g, (sign) =>
          '.-'.includes(sign) ? '.' : rng.pick(signs)
        )
      const [octave, loud] = [mark(['^', 'v', '.']), mark(['X', 'o', '.'])]
      if (/[v^]/.test(octave)) bar['octave'] = octave
      if (/[Xo]/.test(loud)) bar['loud'] = loud
    }
    return bar
  })
  const pattern: Pattern = { kind: 'pattern', name: `any-${index}`, part, bars }
  if (hits.startsWith('1')) pattern.in = rng.pick(['chord', 'key'] as const)
  if (rng.chance(0.5))
    pattern.note = 'A remark: with a colon, `signs` and | bars.'
  if (part === 'fill') pattern.lands = 'crash'
  return pattern
}

describe('text and data', () => {
  it('gives the same text again', () => {
    expect(`\n${writeItems(read(OUTRUN_TEXT))}`).toBe(OUTRUN_TEXT)
    expect(`\n${writeItems(read(SAMPLE_TEXT))}`).toBe(SAMPLE_TEXT)
  })

  it('gives the same data again, also after a trip through JSON', () => {
    const items = [
      ...Object.values(outrun.progressions),
      ...Object.values(outrun.patterns),
      sampleSheet,
    ]
    const copy = JSON.parse(JSON.stringify(items)) as Item[]
    expect(read(writeItems(copy))).toEqual(items)
  })

  it('gives back any pattern that can be drawn', () => {
    const rng = new Rng('patterns')
    for (let index = 0; index < 500; index++) {
      const pattern = drawPattern(rng, index)
      const text = writeItem(pattern)
      const [copy] = read(text)
      expect(copy).toEqual(pattern)
      expect(copy && writeItem(copy)).toBe(text)
    }
  })

  it('writes loose text in one way', () => {
    const [item] = read(
      [
        'pattern:   loose-1  ',
        '  part: bass',
        'bar 1',
        ' notes 1.11 1.11   1.11 1.18',
        '    octave ................',
        'loud    X... .... .... ....',
      ].join('\r\n')
    )
    expect(item && writeItem(item)).toBe(
      `pattern: loose-1
part: bass
in: chord

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1.11 1.11 1.11 1.18
loud    X... .... .... ....
`
    )
  })

  it('keeps a note in one line', () => {
    const [pattern] = Object.values(outrun.patterns)
    if (!pattern) throw new Error('no pattern')
    const [copy] = read(writeItem({ ...pattern, note: 'one\ntwo' }))
    expect(copy?.note).toBe('one two')
  })

  it('puts changes on top of a library', () => {
    const change = read(`progression: night-1
mode: minor
harmony: i | iv
`)
    const library = makeLibrary([
      ...Object.values(outrun.progressions),
      ...change,
    ])
    expect(library.progressions['night-1']?.harmony).toEqual([['i'], ['iv']])
    expect(library.progressions['dawn-1']).toBeDefined()
  })
})
