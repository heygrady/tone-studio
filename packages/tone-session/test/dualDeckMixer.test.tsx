import { renderChannels } from '@heygrady/solid-tone/components'
import {
  createDeckMixer,
  type DeckMixerPhase,
  type DeckMixerSnapshot,
  type DjTransitionTrick,
  PreDelay,
  resolveMixOutStartBar,
} from '@heygrady/tone-mixer'
import {
  assembleSongWithMotifs,
  type DjTransitionStyle,
} from '@heygrady/tone-song'
import { nightdrivePack, outrunPack } from '@heygrady/tone-song/packs'
import { describe, expect, it } from 'vite-plus/test'
import { type DjController, DjSoundtrack } from '../src/DjSoundtrack.js'
import { DualDeckSoundtrack } from '../src/DualDeckSoundtrack.js'
import { resolveProduction } from '../src/production.js'
import { nightdrive, outrun } from '../src/rigs/index.js'
import { readSession } from '../src/session.js'

function assertCleanStereoAudio(
  left: Float32Array | undefined,
  right: Float32Array | undefined
): { readonly rmsEnergy: number; readonly maxDelta: number } {
  expect(left).toBeDefined()
  expect(right).toBeDefined()
  if (!left || !right) return { rmsEnergy: 0, maxDelta: 0 }

  let sumSq = 0
  let maxDelta = 0
  let prevL = left[0] ?? 0
  let prevR = right[0] ?? 0
  for (let i = 0; i < left.length; i++) {
    const l = left[i] ?? 0
    const r = right[i] ?? 0
    expect(Number.isFinite(l)).toBe(true)
    expect(Number.isFinite(r)).toBe(true)
    sumSq += l * l + r * r
    if (i > 0) {
      maxDelta = Math.max(maxDelta, Math.abs(l - prevL), Math.abs(r - prevR))
    }
    prevL = l
    prevR = r
  }
  const rmsEnergy = Math.sqrt(sumSq / Math.max(1, left.length * 2))
  return { rmsEnergy, maxDelta }
}

describe('Dual-Deck DJ Mixer (Wave C)', () => {
  it('locks PLAYING_A -> CUED_B -> CROSSFADING_TO_B -> PLAYING_B to ArrangementCueSheet.mixOutStartBar', () => {
    const { sheet: trackA } = assembleSongWithMotifs(
      nightdrivePack,
      {
        name: 'deck-a-natural',
        style: 'nightdrive',
        key: 'A minor',
        tempo: 118,
        targetBars: 32,
      },
      'deck-a-seed'
    )
    const mixOut = trackA.cueSheet?.mixOutStartBar
    expect(mixOut).toBeDefined()
    if (mixOut === undefined) return

    const startBar = resolveMixOutStartBar({
      trackStartBar: 0,
      currentBar: 0,
      fallbackBars: 32,
      overlapBars: 4,
      mixOutStartBar: mixOut,
    })
    expect(startBar).toBe(Math.round(mixOut))

    const mixer = createDeckMixer({ initialDeck: 'A', initialTempo: 118 })
    expect(mixer.snapshot().phase).toBe('PLAYING_A')

    const cued = mixer.cue({
      startBar,
      overlapBars: 4,
      style: 'bass-swap',
      fromTempo: 118,
      toTempo: 122,
    })
    expect(cued.phase).toBe('CUED_B')
    expect(mixer.advance(startBar - 1).phase).toBe('CUED_B')

    const entering = mixer.advance(startBar)
    expect(entering.phase).toBe('CROSSFADING_TO_B')
    expect(entering.deckAActive).toBe(true)
    expect(entering.deckBActive).toBe(true)

    const mid = mixer.advance(startBar + 2)
    expect(mid.phase).toBe('CROSSFADING_TO_B')
    expect(mid.progress).toBeCloseTo(0.5, 5)
    expect(mid.mix.deckA.low).toBe(0)
    expect(mid.mix.deckB.low).toBe(0)

    const done = mixer.advance(startBar + 4)
    expect(done.phase).toBe('PLAYING_B')
    expect(done.activeDeck).toBe('B')
    expect(done.deckAActive).toBe(false)
    expect(done.deckBActive).toBe(true)
  })

  it.each([
    'bass-swap',
    'filter-wash',
    'ambient-bridge',
    'riser-drop',
  ] satisfies readonly DjTransitionStyle[])(
    'renders finite, click-free, NaN-free overlapping dual-deck audio for %s',
    async (style: DjTransitionTrick) => {
      const { sheet: sheetA } = assembleSongWithMotifs(
        nightdrivePack,
        {
          name: `dual-a-${style}`,
          style: 'nightdrive',
          key: 'A minor',
          tempo: 124,
          targetBars: 16,
        },
        `dual-a-${style}`
      )
      const { sheet: sheetB } = assembleSongWithMotifs(
        outrunPack,
        {
          name: `dual-b-${style}`,
          style: 'outrun',
          key: 'E minor',
          tempo: 128,
          targetBars: 16,
        },
        `dual-b-${style}`
      )

      const mixer = createDeckMixer({ initialDeck: 'A', initialTempo: 124 })
      mixer.cue({
        startBar: 1,
        overlapBars: 1,
        style,
        fromTempo: 124,
        toTempo: 128,
      })

      const seenPhases = new Set<DeckMixerPhase>()
      const prod = resolveProduction('studio')

      const [left, right] = await renderChannels(4.5, () => (
        <DualDeckSoundtrack
          deckA={{
            trackKey: `a-${style}`,
            sheet: sheetA,
            rig: nightdrive,
            library: nightdrivePack.library,
            seed: `a-${style}`,
            startBar: 0,
            production: prod,
          }}
          deckB={{
            trackKey: `b-${style}`,
            sheet: sheetB,
            rig: outrun,
            library: outrunPack.library,
            seed: `b-${style}`,
            startBar: 1,
            production: prod,
          }}
          mixer={mixer}
          fade={0}
          onMixerSnapshot={(snap) => {
            seenPhases.add(snap.phase)
          }}
        />
      ))

      const { rmsEnergy, maxDelta } = assertCleanStereoAudio(left, right)
      expect(rmsEnergy).toBeGreaterThan(0.005)
      // No hard DC-step clicks across the overlapping crossfade.
      expect(maxDelta).toBeLessThan(1.5)
      expect(seenPhases.has('CUED_B')).toBe(true)
      expect(seenPhases.has('CROSSFADING_TO_B')).toBe(true)
      expect(seenPhases.has('PLAYING_B')).toBe(true)
    },
    30_000
  )

  it('keeps single-deck <DjSoundtrack> default untouched and supports dualDeck opt-in with lazy Deck B', async () => {
    // 1. Default single-deck mode: onDeckMixerSnapshot is never invoked.
    const singleMixerEvents: DeckMixerSnapshot[] = []
    const [singleL, singleR] = await renderChannels(1.5, () => (
      <DjSoundtrack
        station="nightdrive-radio"
        seed="single-default"
        barsPerTrack={16}
        fade={0}
        onDeckMixerSnapshot={(snap) => singleMixerEvents.push(snap)}
      />
    ))
    const singleStats = assertCleanStereoAudio(singleL, singleR)
    expect(singleStats.rmsEnergy).toBeGreaterThan(0.001)
    expect(singleMixerEvents).toHaveLength(0)

    // 2. Dual-deck opt-in: starts in PLAYING_A (Deck B unmounted until skip/cue),
    // then overlaps through CUED_B -> CROSSFADING_TO_B -> PLAYING_B cleanly.
    let controller: DjController | undefined
    const dualPhases = new Set<DeckMixerPhase>()
    const [dualL, dualR] = await renderChannels(
      4.5,
      () => (
        <DjSoundtrack
          station="outrun-arcade"
          seed="dual-opt-in"
          barsPerTrack={16}
          dualDeck={true}
          overlapBars={1}
          transitionStyle="bass-swap"
          fade={0}
          onController={(ctrl) => {
            controller = ctrl
          }}
          onDeckMixerSnapshot={(snap) => {
            dualPhases.add(snap.phase)
          }}
        />
      ),
      {
        events: [
          [
            0.4,
            () => {
              controller?.skipNext()
            },
          ],
        ],
      }
    )

    const dualStats = assertCleanStereoAudio(dualL, dualR)
    expect(dualStats.rmsEnergy).toBeGreaterThan(0.001)
    expect(dualPhases.has('PLAYING_A')).toBe(true)
    expect(dualPhases.has('CUED_B')).toBe(true)
    expect(dualPhases.has('CROSSFADING_TO_B')).toBe(true)
    expect(dualPhases.has('PLAYING_B')).toBe(true)
  }, 30_000)

  it('emits live plan, spotlight, and onLiveRig introspection in dualDeck mode', async () => {
    let statusWithPlan = 0
    let statusWithSpotlight = 0
    let liveRigCalls = 0

    await renderChannels(1.5, () => (
      <DjSoundtrack
        station="synthwave-fm"
        seed="dual-introspect"
        dualDeck={true}
        overlapBars={2}
        barsPerTrack={16}
        fade={0}
        onStatus={(status) => {
          if (status.plan !== undefined) statusWithPlan++
          if (status.spotlight !== undefined) statusWithSpotlight++
        }}
        onLiveRig={() => {
          liveRigCalls++
        }}
      />
    ))

    expect(statusWithPlan).toBeGreaterThan(0)
    expect(statusWithSpotlight).toBeGreaterThan(0)
    expect(liveRigCalls).toBeGreaterThan(0)
  }, 30_000)

  it('validates MasterProfile (tapeDrive, ceilingDb, limiter, warmthLowpassHz, compressor) and exports PreDelay', () => {
    expect(typeof PreDelay).toBe('function')
    const result = readSession({
      tempo: 120,
      clips: [],
      rig: {
        ...nightdrive,
        masterProfile: {
          tapeDrive: 0.18,
          ceilingDb: -1.5,
          limiter: true,
          warmthLowpassHz: 16_000,
          compressor: {
            thresholdDb: -14,
            ratio: 2.5,
            attackSec: 0.02,
            releaseSec: 0.18,
          },
        },
      },
    })
    expect(result.errors).toBeUndefined()
    expect(result.session?.rig.masterProfile?.ceilingDb).toBe(-1.5)
    expect(result.session?.rig.masterProfile?.limiter).toBe(true)
  })
})
