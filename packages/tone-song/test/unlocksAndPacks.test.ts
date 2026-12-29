import { describe, expect, it } from 'vite-plus/test'
import { assembleSong, resolveSongForm } from '../src/assembleSong.js'
import { voiceSection } from '../src/compose/voiceSection.js'
import { FORMS } from '../src/forms.js'
import { assembleSongWithMotifs } from '../src/motif.js'
import { library } from '../src/outrun.js'
import { PACK_NAMES, PACKS } from '../src/packs.js'

describe('tone-song unlocks & 7-station packs parity', () => {
  it('supports 8-bar harmony cleanly in verse-chorus while staying 64 bars', () => {
    const form = FORMS['verse-chorus']
    const total = form.sections.reduce((sum, s) => sum + s.bars, 0)
    expect(total).toBe(64)
    const chorusA = form.sections.find((s) => s.name === 'chorus-a')
    expect(chorusA?.bars).toBe(16)
    expect((chorusA?.bars ?? 0) % 8).toBe(0)
  })

  it('resolves form phrase cleanly in a single pass inside assembleSongWithMotifs', () => {
    const formName = resolveSongForm(
      undefined,
      PACKS.starlight,
      'starlight',
      42
    )
    const result = assembleSongWithMotifs(
      PACKS.starlight,
      { style: 'starlight' },
      42
    )
    expect(result.sheet.phrase).toBe(FORMS[formName].phrase)
    expect(result.sheet.sections.length).toBeGreaterThan(0)
  })

  it('ships all 9 style/station packs in PACK_NAMES and PACKS', () => {
    expect(PACK_NAMES).toHaveLength(9)
    for (const name of PACK_NAMES) {
      const pack = PACKS[name]
      expect(pack.name).toBe(name)
      expect(pack.sheets.length).toBeGreaterThan(0)
      const assembled = assembleSong(pack, { style: pack.defaultStyle }, 7)
      expect(assembled.sections.length).toBeGreaterThan(0)
    }
  })

  it('voices harmonicPush sections cleanly with zero overlapping or zero-length spans', () => {
    const sheet = assembleSong(
      library,
      { style: 'outrun', form: 'verse-chorus' },
      11
    )
    const section = sheet.sections.find((s) => s.role === 'peak')
    expect(section).toBeDefined()
    if (section === undefined) return
    const pushedSection = { ...section, harmonicPush: true }
    const voiced = voiceSection(
      { sheet, section: pushedSection, start: 0, bar: 0, round: 0, seed: 11 },
      undefined,
      library
    )
    expect(voiced.length).toBeGreaterThan(0)
    for (let i = 0; i < voiced.length; i++) {
      const span = voiced[i]
      expect(span).toBeDefined()
      if (span === undefined) continue
      expect(span.to).toBeGreaterThan(span.from)
      const prev = i > 0 ? voiced[i - 1] : undefined
      if (prev !== undefined) {
        expect(span.from).toBeGreaterThanOrEqual(prev.to)
      }
    }
  })
})
