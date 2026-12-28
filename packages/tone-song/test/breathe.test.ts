import { DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  applyPocketDrop,
  ARP_DROP_BELOW,
  ARP_DUCK_AMOUNT,
  duckArpUnderLead,
  fillCoversPocket,
} from '../src/compose/breathe.js'
import { assembleSong, compose, countBars, startSong } from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('arrangement breathing', () => {
  it('ducks arp velocity under active lead notes and drops soft off-16ths', () => {
    const lead = [{ step: 0, length: 8, note: 69, loudness: 100 }]
    const arp = [
      { step: 0, length: 1, note: 60, loudness: 90 }, // covered, on beat -> duck
      { step: 1, length: 1, note: 64, loudness: 50 }, // covered, soft off-16th -> drop
      { step: 3, length: 1, note: 67, loudness: ARP_DROP_BELOW }, // covered, loud enough -> duck
      { step: 8, length: 1, note: 60, loudness: 90 }, // lead resting -> untouched
    ]
    const breathed = duckArpUnderLead(arp, lead)
    expect(breathed).toEqual([
      { step: 0, length: 1, note: 60, loudness: 90 - ARP_DUCK_AMOUNT },
      {
        step: 3,
        length: 1,
        note: 67,
        loudness: ARP_DROP_BELOW - ARP_DUCK_AMOUNT,
      },
      { step: 8, length: 1, note: 60, loudness: 90 },
    ])
  })

  it('mutes kick and trims bass across steps 12..15 on pocket drops', () => {
    const drums = [
      { step: 0, length: 1, note: DRUM_NOTES.kick, loudness: 100 },
      { step: 4, length: 1, note: DRUM_NOTES.snare, loudness: 90 },
      { step: 8, length: 1, note: DRUM_NOTES.kick, loudness: 100 },
      { step: 12, length: 1, note: DRUM_NOTES.kick, loudness: 100 },
    ]
    expect(applyPocketDrop('drums', drums, 0)).toEqual([
      drums[0],
      drums[1],
      drums[2],
    ])

    const bass = [
      { step: 4, length: 12, note: 33, loudness: 90 },
      { step: 12, length: 4, note: 33, loudness: 90 },
    ]
    expect(applyPocketDrop('bass', bass, 0)).toEqual([
      { step: 4, length: 8, note: 33, loudness: 90 },
    ])
  })

  it('detects when a fill already covers the final beat', () => {
    const toms = outrun.library.patterns['toms-1']
    expect(fillCoversPocket(toms)).toBe(true)
    expect(fillCoversPocket(undefined)).toBe(false)
  })

  it('applies 1-beat pocket drops before high-energy drops when no fill covers the pocket', () => {
    const base = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'pkt'
    )
    const noFill = {
      ...base,
      sections: base.sections.map((section) => {
        if (section.name === 'cruise') {
          return {
            ...section,
            moods: { ...section.moods, energy: 0.85 },
          }
        }
        if (section.name !== 'build') return section
        const { fill: _, ...restLayers } = section.layers
        return {
          ...section,
          layers: {
            ...restLayers,
            // Extend drums all the way to bar 8 so pocket drop cuts kick on bar 15 steps 12..15.
            drums: { patterns: ['drive-1'] },
          },
        }
      }),
    }
    // `build` is bars 8..15 (last bar = 15, before high-energy `cruise` drop at bar 16).
    const plain = compose(noFill, outrun.library, noFill.seed, {
      from: 15,
      to: 16,
    })
    const breathed = compose(
      noFill,
      outrun.library,
      noFill.seed,
      { from: 15, to: 16 },
      { breathe: true }
    )
    const kicks = (clips: typeof plain) =>
      clips
        .find((c) => c.part === 'drums')
        ?.notes.filter((n) => n.note === DRUM_NOTES.kick)
        .map((n) => n.step) ?? []

    expect(kicks(plain).some((step) => step >= 12)).toBe(true)
    expect(kicks(breathed).some((step) => step >= 12)).toBe(false)
    // Beats 1..3 stay intact (no 2-beat dropout!).
    expect(kicks(breathed).some((step) => step === 8)).toBe(
      kicks(plain).some((step) => step === 8)
    )
  })

  it('is deterministic through startSong and leaves default compose untouched', () => {
    const sheet = assembleSong(outrun.library, { style: 'nightdrive' }, 'br-1')
    const plain = compose(sheet, outrun.library, sheet.seed, {
      from: 0,
      to: countBars(sheet),
    })
    const breathed = compose(
      sheet,
      outrun.library,
      sheet.seed,
      { from: 0, to: countBars(sheet) },
      { breathe: true }
    )
    // Peak section has both lead & arp, so arp velocity shifts under lead.
    expect(breathed).not.toEqual(plain)

    const run = () =>
      startSong([sheet], outrun.library, sheet.seed, {
        breathe: true,
      }).compose({ from: 40, to: 56 })
    expect(run()).toEqual(run())
  })
})
