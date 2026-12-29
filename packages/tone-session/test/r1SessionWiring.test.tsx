import { STYLE_NAMES } from '@heygrady/tone-song'
import { PACKS, type PackName } from '@heygrady/tone-song/packs'
import { createRoot, createSignal, flush, untrack } from 'solid-js'
import { describe, expect, it, vi } from 'vite-plus/test'
import { cueMoods } from '../src/director.js'
import { DjSoundtrack } from '../src/DjSoundtrack.js'
import { resolveBarMixState } from '../src/mixEngineer.js'
import {
  backbeatDelayForStyle,
  chordStrumForStyle,
  grooveForStyle,
} from '../src/production.js'
import { nightdrive } from '../src/rigs/index.js'
import type { SoundtrackProps } from '../src/Soundtrack.js'

const capturedProps: SoundtrackProps[] = []

vi.mock('../src/Soundtrack.js', () => ({
  Soundtrack: (props: SoundtrackProps) => {
    capturedProps.push(
      untrack(() => ({
        rig: props.rig,
        pack: props.pack,
        sheets: props.sheets,
        targetSheet: props.targetSheet,
        transitionStyle: props.transitionStyle,
        seed: props.seed,
        baseMoods: props.baseMoods,
        cue: props.cue,
        moods: props.moods,
      }))
    )
    return null
  },
}))

describe('Round 1 Lane 3 — DjSoundtrack 4-tier mood precedence & wiring', () => {
  it('passes dj.targetMoods() as baseMoods so cue="peak" is never shadowed', () => {
    capturedProps.length = 0
    const dispose = createRoot((end) => {
      DjSoundtrack({
        station: 'deep-space',
        seed: 'precedence-test',
        cue: 'peak',
      })
      return end
    })
    dispose()

    const last = capturedProps.at(-1)
    expect(last).toBeDefined()
    const style = last?.sheets?.[0]?.style
    expect(style).toBeDefined()
    expect(last?.pack).toBe(PACKS[style as PackName])
    expect(last?.cue).toBe('peak')
    // Explicit moods must remain undefined when caller did not pass moods,
    // so <Soundtrack> resolves sheetMoods < baseMoods < cue("peak") < moods.
    expect(last?.moods).toBeUndefined()
    expect(last?.baseMoods?.energy).toBeDefined()
    expect(last?.baseMoods?.energy ?? 1).toBeLessThan(
      cueMoods('peak').energy ?? 0
    )
  })

  it('forwards explicit transitionStyle override to <Soundtrack>', () => {
    capturedProps.length = 0
    const dispose = createRoot((end) => {
      DjSoundtrack({
        station: 'synthwave-fm',
        seed: 'transition-test',
        transitionStyle: 'filter-wash',
      })
      return end
    })
    dispose()

    const last = capturedProps.at(-1)
    expect(last?.transitionStyle).toBe('filter-wash')
  })

  it('preserves exact requested station when fast-forwarding initialTrack > everyTracks with autoRotate enabled', () => {
    const [mountedSnap, setMountedSnap] = createSignal<
      | {
          readonly stationId: string
          readonly trackIndex: number
          readonly autoRotateEnabled: boolean
        }
      | undefined
    >(undefined)
    const dispose = createRoot((end) => {
      DjSoundtrack({
        station: 'outrun-arcade',
        seed: 'radio-42034',
        initialTrack: 12,
        autoRotate: { enabled: true, everyTracks: 3 },
        onSnapshot: (snap) => {
          // Writing to a parent Solid 2 signal inside onSnapshot must NOT throw
          // REACTIVE_WRITE_IN_OWNED_SCOPE during mount.
          setMountedSnap({
            stationId: snap.station.id,
            trackIndex: snap.current.index,
            autoRotateEnabled: snap.autoRotate.enabled,
          })
        },
      })
      return end
    })
    flush()
    expect(untrack(mountedSnap)).toEqual({
      stationId: 'outrun-arcade',
      trackIndex: 12,
      autoRotateEnabled: true,
    })
    dispose()
  })
})

describe('Round 1 Lane 3 — resolveBarMixState & exhaustive production tables', () => {
  it('resolveBarMixState applies spotlight, key-tracked tonicHz, and phrasePhase', () => {
    const resolved = resolveBarMixState(nightdrive, {
      moods: { energy: 0.78, brightness: 0.6, space: 0.5 },
      step: 7 * 16 + 8,
      tonicRoot: 'A',
      plan: {
        bar: 7,
        sheet: 'nightdrive-1',
        section: 'chorus',
        sectionRole: 'peak',
        barInSection: 7,
        sectionBars: 8,
        chord: 'Am',
        patterns: {
          drums: 'd1',
          bass: 'b1',
          chords: 'c1',
          arp: 'a1',
          lead: 'l1',
        },
      },
    })

    expect(resolved.spotlight?.leadActive).toBe(true)
    expect(resolved.spotlight?.sectionKind).toBe('peak')
    expect(resolved.rootMidi).toBe(33)
    expect(resolved.tonicHz).toBeCloseTo(55, 2)
    expect(resolved.phrasePhase).toBeGreaterThan(0.875)
    // Peak section bloom boosts high shelf EQ on drums & lead.
    expect(resolved.rig.parts.drums?.channel.eq?.highDb).toBeCloseTo(3, 5)
    expect(resolved.rig.parts.lead?.channel.eq?.highDb).toBeCloseTo(2.5, 5)
  })

  it('covers every StyleName in grooveForStyle, chordStrumForStyle, and backbeatDelayForStyle', () => {
    for (const style of STYLE_NAMES) {
      const groove = grooveForStyle(style)
      expect(groove.timing).toBeGreaterThanOrEqual(0)
      expect(groove.velocity).toBeGreaterThanOrEqual(0)
      expect(groove.swing).toBeGreaterThanOrEqual(0)
      expect(chordStrumForStyle(style)).toBeGreaterThanOrEqual(0)
      expect(backbeatDelayForStyle(style, 120)).toBeGreaterThanOrEqual(0)
    }
  })
})
