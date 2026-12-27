import { describe, expect, it } from 'vite-plus/test'
import { addTension, readChord } from '../src/harmony/chord.js'
import { type Key, nameNote, readKey } from '../src/harmony/key.js'

function key(name: string): Key {
  const found = readKey(name)
  if (!found) throw new Error(`no key ${name}`)
  return found
}

function names(keyName: string, numerals: string): string {
  return numerals
    .split(' ')
    .map((n) => readChord(n, key(keyName)).chord?.name ?? '?')
    .join(' ')
}

describe('chords by their numerals', () => {
  it('counts the steps of the scale of the key', () => {
    expect(names('A minor', 'i iidim III iv v V VI VII')).toBe(
      'Am Bdim C Dm Em E F G'
    )
    expect(names('C major', 'I ii iii IV V vi viidim')).toBe(
      'C Dm Em F G Am Bdim'
    )
    expect(names('D dorian', 'i ii III IV v VII')).toBe('Dm Em F G Am C')
  })

  it('spells the notes as the key does', () => {
    expect(names('D minor', 'i VI III VII bII')).toBe('Dm Bb F C Eb')
    expect(names('F# minor', 'i VI III VII V')).toBe('F#m D A E C#')
    expect(names('Eb major', 'I IV V vi bVII')).toBe('Eb Ab Bb Cm Db')
    expect(names('A minor', '#viidim')).toBe('G#dim')
  })

  it('spells single notes as the key does', () => {
    const spell = (keyName: string, ...notes: number[]) =>
      notes.map((note) => nameNote(note, key(keyName))).join(' ')
    expect(spell('D minor', 60, 61, 70)).toBe('C4 C#4 Bb4')
    expect(spell('A minor', 57, 68, 60)).toBe('A3 G#4 C4')
    expect(spell('Gb major', 59, 60, 66)).toBe('Cb4 C4 Gb4')
    expect(spell('C# major', 60, 61)).toBe('B#3 C#4')
  })

  it('knows the endings', () => {
    expect(
      names('C major', 'V7 Imaj7 ii7 vi9 IVadd9 Vsus4 Isus2 I5 iv6 Iaug')
    ).toBe('G7 Cmaj7 Dm7 Am9 Fadd9 Gsus4 Csus2 C5 Fm6 Caug')
  })
})

describe('tension', () => {
  const tense = (keyName: string, numeral: string, tension: number): string => {
    const { chord } = readChord(numeral, key(keyName))
    return chord ? addTension(chord, key(keyName), tension).name : '?'
  }

  it('adds the seventh and then the ninth of the scale', () => {
    expect(tense('A minor', 'i', 0.49)).toBe('Am')
    expect(tense('A minor', 'i', 0.5)).toBe('Am7')
    expect(tense('A minor', 'i', 0.75)).toBe('Am9')
    expect(tense('A minor', 'VI', 0.5)).toBe('Fmaj7')
    expect(tense('A minor', 'V', 0.5)).toBe('E7')
    expect(tense('C major', 'I', 1)).toBe('Cmaj9')
  })

  it('leaves out a ninth that would rub against the root', () => {
    expect(tense('C major', 'iii', 1)).toBe('Em7')
  })

  it('leaves alone what is special already', () => {
    for (const numeral of ['Isus4', 'I5', 'Iaug', 'iidim', 'IVadd9']) {
      expect(tense('C major', numeral, 1)).toBe(names('C major', numeral))
    }
  })
})
