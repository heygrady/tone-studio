import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import outrunBass from '@heygrady/tone-song/library/outrun/bass.txt?raw'
import { describe, expect, it } from 'vite-plus/test'
import { LIBRARY_FOLDER, readFolder } from '../src/files.js'
import { readItems, startSong, writeItems } from '../src/index.js'
import * as outrun from '../src/outrun.js'

const files = readdirSync(LIBRARY_FOLDER, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.endsWith('.txt'))
  .toSorted()

describe('the library', () => {
  it.each(files)('is written as the tools write it: %s', (name) => {
    const text = readFileSync(join(LIBRARY_FOLDER, name), 'utf8')
    expect(writeItems(readItems(text).items)).toBe(text)
  })

  it('has nothing wrong in it', () => {
    const { problems, sheets } = readFolder(join(LIBRARY_FOLDER, 'outrun'))
    expect(problems).toBe('')
    expect(sheets.map(({ name }) => name)).toEqual([
      'drift-1',
      'orbit-1',
      'mist-1',
      'pulse-song-1',
      'ember-1',
      'forge-1',
      'circuit-1',
      'abyss-1',
      'crown-1',
      'nightdrive-1',
      'midnight-1',
      'neon-rain-1',
      'starway-1',
      'horizon-song-1',
      'velvet-1',
      'sample-1',
    ])
  })

  it('is packed as plain data for apps', () => {
    const { library, sheets } = readFolder(join(LIBRARY_FOLDER, 'outrun'))

    // If this fails: yarn workspace @heygrady/tone-song pack-music
    expect(outrun.library).toEqual(library)
    expect(outrun.sheets).toEqual(sheets)
    expect(outrun.outrunPack).toEqual({
      name: 'outrun',
      library,
      sheets,
      defaultStyle: 'nightdrive',
    })
    expect(
      startSong(outrun.sheets, outrun.library, 1).compose({ from: 0, to: 16 })
    ).not.toEqual([])
  })

  it('can be loaded by a browser app, file by file', () => {
    expect(readItems(outrunBass).items.map(({ name }) => name)).toEqual([
      'roll-1',
      'octaves-1',
      'glide-1',
      'drone-1',
      'breathe-1',
      'bounce-1',
      'gallop-1',
      'step-1',
      'stab-1',
      'climb-1',
      'sub-pulse-1',
      'pedal-turn-1',
      'offbeat-1',
      'funk-push-1',
      'melodic-walk-1',
      'tron-ostinato-1',
      'dub-pocket-1',
      'seq-arp-bass-1',
      'acid-slide-1',
      'walkup-1',
      'heartbeat-1',
      'dotted-drive-1',
      'descend-turn-1',
      'call-response-bass-1',
      'italo-pump-1',
      'disco-flip-1',
      'electro-sync-1',
      'slap-pop-1',
      'funk-bridge-1',
      'new-wave-1',
      'lyrical-step-1',
      'dorian-stride-1',
      'ostinato-pulse-1',
      'ostinato-climb-1',
      'cyber-march-1',
      'dub-deep-1',
      'halftime-drop-1',
      'velvet-sub-1',
      'seq-triad-1',
      'seq-fifth-1',
      'seq-cascade-1',
      'acid-squelch-1',
      'acid-bounce-1',
      'acid-climb-1',
      'walkup-octave-1',
      'walkdown-1',
      'walk-arc-1',
      'nocturne-pedal-1',
      'shadow-turn-1',
      'tresillo-1',
      'clave-bass-1',
      'anthem-bass-1',
      'bass-solo-octave-1',
      'bass-solo-acid-1',
      'bass-solo-funk-1',
      'bass-solo-dark-1',
    ])
  })

  it('plays every packed sheet cleanly without illegal overlaps', () => {
    const song = startSong(outrun.sheets, outrun.library, 'audit')
    let bar = 0
    for (const sheet of outrun.sheets) {
      const length = sheet.sections.reduce((sum, s) => sum + s.bars, 0)
      const clips = song.compose({ from: bar, to: bar + length })
      expect(clips.length).toBeGreaterThan(0)
      for (const { part, notes } of clips) {
        if (part === 'drums' || part === 'chords') continue
        for (let i = 0; i < notes.length - 1; i++) {
          const note = notes[i]
          const next = notes[i + 1]
          if (!note || !next) continue
          const overlap = note.step + note.length - next.step
          if (overlap > 0) expect(overlap).toBe(0.5)
        }
      }
      bar += length
    }
  })
})
