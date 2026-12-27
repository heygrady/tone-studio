import { describe, expect, it } from 'vite-plus/test'
import { readBack, showBars, showSheet } from '../src/index.js'
import { outrun, sampleSheet } from './fixtures/song.js'

describe('showSheet', () => {
  const lines = showSheet(sampleSheet, outrun).split('\n')
  const line = (start: string) => lines.find((l) => l.startsWith(start)) ?? ''

  it('says what the song is', () => {
    expect(lines[0]).toBe('fixture-1   outrun, A minor, tempo 104, seed 1984')
    expect(lines[1]).toBe('64 bars, 2:28, then on from drive')
  })

  it('has one sign for each bar of each part', () => {
    expect(line('bass').slice(11)).toMatch(/^\.{4}[x*]{60}$/)
    expect(line('lead').slice(11)).toMatch(/^\.{24}[x*]{8}\.{12}[x*]{12}\.{8}$/)
    expect(line('drums').slice(11)).toMatch(/^\.{7}fx.{6}f.{7}f.{7}f/)
  })

  it('has the moods on their way', () => {
    expect(line('energy').slice(11, 11 + 9)).toBe('222333445')
    expect(line('space').slice(11, 11 + 9)).toBe('877666555')
  })

  it('has the names of the chords over the notes of each bar', () => {
    const start = lines.indexOf('drive, bars 9 to 24') + 1
    const cells = lines.slice(start, start + 4).map((l) => l.split(/\s+/))
    expect(cells[0]).toEqual([
      'bar',
      '9',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
    ])
    expect(cells[1]?.slice(2)).toEqual([
      'Am',
      'F',
      'C',
      'G',
      'Am',
      'F',
      'C',
      'G',
    ])
    expect(cells[2]?.slice(0, 2)).toEqual(['drums', 'drive-1'])
    expect(cells[2]).toHaveLength(10)
  })

  it('names the fill and the pattern that this take has', () => {
    const fills = (seed: number) =>
      showSheet(sampleSheet, outrun, seed)
        .split('\n')
        .filter((l) => l.startsWith('fill'))
        .join()
    expect(fills(1984)).toMatch(/toms-1/)
    expect(new Set([1, 2, 3, 4, 5].map(fills)).size).toBeGreaterThan(1)
  })

  it('keeps its columns with long names and several chords in a bar', () => {
    const { 'roll-1': bass } = outrun.patterns
    const [, section] = sampleSheet.sections
    if (!bass || !section) throw new Error('missing parts of the sample')
    const name = 'a-very-long-name-1'
    const { loop: _, ...once } = sampleSheet
    const sheet = {
      ...once,
      sections: [
        {
          ...section,
          harmony: [['i', 'VII', 'VImaj7', 'V7'], ['i']],
          layers: { bass: { patterns: [name] } },
        },
      ],
    }
    const library = { ...outrun, patterns: { [name]: { ...bass, name } } }
    const table = showSheet(sheet, library).split('\n')
    const start = table.indexOf('drive, bars 1 to 16') + 1

    const header = table[start] ?? ''
    for (const bar of [1, 2, 3, 8]) {
      const column = header.indexOf(` ${bar}`) + 1
      for (const line of table.slice(start, start + 3)) {
        expect(line.slice(column - 2, column + 1)).toMatch(/^ {2}\S$/)
      }
    }
  })

  it('never has a line that is too long to read', () => {
    expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(100)
  })
})

describe('showBars', () => {
  it('has the played notes by their names', () => {
    expect(showBars(sampleSheet, outrun, 1984, { from: 33, to: 34 }))
      .toMatchInlineSnapshot(`
      "bar 34   rest, its bar 2   G7
      count    1   e   +   a   2   e   +   a   3   e   +   a   4   e   +   a
      kick     X   .   .   .   .   .   .   x   .   .   x   .   .   .   .   .
      snare    .   .   .   .   .   .   .   .   X   .   .   .   .   .   .   .
      hat      x   .   .   .   x   .   .   .   x   .   .   .   x   .   .   .
      bass     G1  -   -   -   -   -   .   .   D2  -   -   ~   G2  -   -   ~
      arp      E4  .   A4  E4  .   .   E4  .   A3  .   .   A3  E5  .   A4  .
      chords   x   -   -   -   -   -   -   -   -   -   -   -   -   -   -   -
               1: G3 D4 F4 B4
      "
    `)
  })

  it('is empty after the end', () => {
    const { loop: _, ...once } = sampleSheet
    expect(showBars(once, outrun, 1, { from: 64, to: 70 })).toBe('')
  })
})

describe('readBack', () => {
  it('says which beats a pattern has', () => {
    const { 'drive-2': drums, 'glide-1': bass } = outrun.patterns
    if (!drums || !bass) throw new Error('missing patterns')
    expect(readBack(drums)).toBe(`drive-2, 1 bar for drums
bar 1
  kick   1 loud, 2 loud, 3 loud, 4 loud
  snare  2 loud, 4 loud, 4a soft
  hat    1, 1+, 1a soft, 2, 2+, 2a soft, 3, 3+, 3a soft, 4
  open   4+
`)
    expect(readBack(bass)).toContain('  notes  1=1, 2+=1, 3=5, 4=8\n')
  })
})
