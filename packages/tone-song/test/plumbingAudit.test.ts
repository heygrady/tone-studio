import { describe, expect, it } from 'vite-plus/test'
import { STYLE_BLUEPRINTS } from '../src/blueprints.js'
import { compose } from '../src/compose/compose.js'
import { assembleSongWithMotifs } from '../src/motif.js'
import { library } from '../src/outrun.js'
import { PACKS, type PackName } from '../src/packs.js'

function signatureOf(clips: ReturnType<typeof compose>): string {
  return clips
    .map(
      (clip) =>
        `${clip.part}:${clip.notes
          .map(
            (n) =>
              `${n.step}:${n.note}:${n.length}:${n.loudness}:${n.legato ? 1 : 0}:${n.articulation ?? ''}`
          )
          .join(',')}`
    )
    .join('|')
}

describe('dead-plumbing & library integrity audit', () => {
  it('verifies effects, breathe, and interlock flags each produce measurable output differences', () => {
    const { sheet, library: extLib } = assembleSongWithMotifs(
      library,
      { style: 'nightdrive', form: 'pre-chorus-drop' },
      'plumbing-audit-1'
    )

    const range = { from: 0, to: 64 }
    const base = signatureOf(
      compose(sheet, extLib, 'plumbing-audit-1', range, {
        effects: false,
        breathe: false,
        interlock: false,
      })
    )
    const withEffects = signatureOf(
      compose(sheet, extLib, 'plumbing-audit-1', range, {
        effects: true,
        breathe: false,
        interlock: false,
      })
    )
    const withBreathe = signatureOf(
      compose(sheet, extLib, 'plumbing-audit-1', range, {
        effects: false,
        breathe: true,
        interlock: false,
      })
    )
    const withInterlock = signatureOf(
      compose(sheet, extLib, 'plumbing-audit-1', range, {
        effects: false,
        breathe: false,
        interlock: true,
      })
    )

    expect(withEffects).not.toBe(base)
    expect(withBreathe).not.toBe(base)
    expect(withInterlock).not.toBe(base)
  })

  it('wires chord-locked motif-a (verse) and motif-b (chorus) patterns into assembleSongWithMotifs', () => {
    const { sheet } = assembleSongWithMotifs(
      library,
      { style: 'outrun' },
      'plumbing-motifs-1'
    )
    const attached = Object.keys(sheet.patterns ?? {})
    expect(attached.some((k) => k.startsWith('motif-a-'))).toBe(true)
    expect(attached.some((k) => k.startsWith('motif-b-'))).toBe(true)
  })

  it('verifies every outrun library pattern and blueprint reference is valid and non-empty', () => {
    const patterns = Object.values(library.patterns)
    const progressions = Object.values(library.progressions)
    expect(patterns.length).toBeGreaterThanOrEqual(228)
    expect(progressions.length).toBeGreaterThanOrEqual(62)

    for (const pattern of patterns) {
      expect(pattern.bars.length, `${pattern.name} bars`).toBeGreaterThan(0)
    }
    for (const prog of progressions) {
      expect(prog.harmony.length, `${prog.name} harmony`).toBeGreaterThan(0)
    }
    for (const [style, bp] of Object.entries(STYLE_BLUEPRINTS)) {
      const styleLib = PACKS[style as PackName]?.library ?? library
      const refs = [
        ...bp.drums,
        ...bp.calmDrums,
        ...bp.fills,
        ...bp.bass,
        ...bp.introBass,
        ...bp.chords,
        ...bp.introChords,
        ...bp.arp,
        ...bp.introArp,
        ...bp.leads,
      ]
      for (const name of refs) {
        expect(
          styleLib.patterns[name],
          `${style} missing pattern ${name}`
        ).toBeDefined()
      }
    }
  })
})
