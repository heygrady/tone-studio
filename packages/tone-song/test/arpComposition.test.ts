import { describe, expect, it } from 'vite-plus/test'
import { assembleSong, FORMS, startSong } from '../src/index.js'
import * as outrun from '../src/outrun.js'

const NEW_ARP_NAMES = [
  'poly-three-1',
  'poly-three-2',
  'poly-five-1',
  'poly-five-2',
  'cascade-wide-1',
  'cascade-wide-2',
  'broken-pluck-1',
  'broken-pluck-2',
] as const

describe('arp composition upgrades', () => {
  it('includes all 8 new polymetric, cascade, and broken-pluck arps in the packed library', () => {
    const allArps = Object.values(outrun.library.patterns).filter(
      (p) => p.part === 'arp'
    )
    expect(allArps.length).toBeGreaterThanOrEqual(42)
    for (const name of NEW_ARP_NAMES) {
      const pattern = outrun.library.patterns[name]
      expect(pattern).toBeDefined()
      expect(pattern?.part).toBe('arp')
      expect(pattern?.bars.length).toBe(2)
    }
  })

  it('uses distinct verse and chorus arp tiers in forms and assembleSong', () => {
    const form = FORMS['pre-chorus-drop']
    expect(form.sections.find((s) => s.name === 'verse')?.arp).toBe('verse')
    expect(form.sections.find((s) => s.name === 'chorus-a')?.arp).toBe('chorus')

    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'arp-tiers-1'
    )
    const verseArp = sheet.sections.find((s) => s.name === 'verse')?.layers.arp
      ?.patterns
    const chorusArp = sheet.sections.find((s) => s.name === 'chorus-a')?.layers
      .arp?.patterns
    expect(verseArp?.length).toBeGreaterThan(0)
    expect(chorusArp?.length).toBeGreaterThan(0)
    expect(chorusArp).not.toEqual(verseArp)
  })

  it('emits staccato and accent articulations on arp under startSong effects', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'arp-artic-1'
    )
    const song = startSong([sheet], outrun.library, 'arp-artic-1', {
      effects: true,
    })
    const clips = song.compose({ from: 0, to: 48 })
    const arp = clips.find((c) => c.part === 'arp')
    expect(arp?.notes.length).toBeGreaterThan(0)
    const hasArticulation = (arp?.notes ?? []).some(
      (n) => n.articulation === 'staccato' || n.articulation === 'accent'
    )
    expect(hasArticulation).toBe(true)
  })
})
