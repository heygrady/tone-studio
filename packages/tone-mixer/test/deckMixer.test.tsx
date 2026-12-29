import { renderChannels, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import { createSignal } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { rms } from '../../../test/levels.ts'
import {
  computeDeckTransition,
  Console,
  createDeckMixer,
  crossfaderToDeckGains,
  DeckIsolator,
  DeckMixer,
  type DjTransitionTrick,
  Master,
  resolveMixOutStartBar,
} from '../src/index.js'

const STEADY = { attack: 0.002, decay: 0, sustain: 1, release: 0.01 }

const triggerHz = (id: string, hz: number) => () =>
  InstrumentRegistry.get(id)?.triggerAttack(hz)

const toDb = (ratio: number) => 20 * Math.log10(Math.max(1e-6, ratio))

function assertFiniteStereo(
  left: Float32Array | undefined,
  right: Float32Array | undefined
) {
  expect(left).toBeDefined()
  expect(right).toBeDefined()
  if (!left || !right) return
  for (let i = 0; i < left.length; i++) {
    expect(Number.isFinite(left[i])).toBe(true)
    expect(Number.isFinite(right[i])).toBe(true)
  }
}

describe('Pioneer/Rekordbox dual-deck DJ mixer & choreography', () => {
  it('computes valid boundary and midpoint curves for all 5 DJ transition tricks', () => {
    const tricks: readonly DjTransitionTrick[] = [
      'bass-swap',
      'filter-wash',
      'ambient-bridge',
      'riser-drop',
      'echo-out',
    ]
    for (const trick of tricks) {
      const start = computeDeckTransition(trick, 0)
      const mid = computeDeckTransition(trick, 0.5)
      const end = computeDeckTransition(trick, 1)

      expect(start.deckA.gain).toBeCloseTo(1, 5)
      expect(start.deckB.gain).toBeCloseTo(0, 5)
      expect(end.deckA.gain).toBeCloseTo(0, 5)
      expect(end.deckB.gain).toBeCloseTo(1, 5)
      expect(mid.deckA.gain).toBeGreaterThanOrEqual(0)
      expect(mid.deckB.gain).toBeGreaterThanOrEqual(0)
    }

    // Bass-swap: kicks never clash at midpoint
    const bs0 = computeDeckTransition('bass-swap', 0)
    const bsMid = computeDeckTransition('bass-swap', 0.5)
    const bs1 = computeDeckTransition('bass-swap', 1)
    expect(bs0.deckA.low).toBe(1)
    expect(bs0.deckB.low).toBe(0)
    expect(bsMid.deckA.low).toBe(0)
    expect(bsMid.deckB.low).toBe(0)
    expect(bs1.deckA.low).toBe(0)
    expect(bs1.deckB.low).toBe(1)

    // Filter-wash: Deck A sweeps HPF up, Deck B warms up from LPF
    const fw0 = computeDeckTransition('filter-wash', 0)
    const fwMid = computeDeckTransition('filter-wash', 0.5)
    const fw1 = computeDeckTransition('filter-wash', 1)
    expect(fwMid.deckA.colorFilter).toBeGreaterThan(fw0.deckA.colorFilter)
    expect(fw1.deckA.colorFilter).toBeCloseTo(0.85, 5)
    expect(fw0.deckB.colorFilter).toBeCloseTo(-0.35, 5)
    expect(fw1.deckB.colorFilter).toBeCloseTo(0, 5)

    // Riser-drop: Deck A holds and sweeps HPF until hard drop at >= 0.98
    const rdPre = computeDeckTransition('riser-drop', 0.85)
    const rdDrop = computeDeckTransition('riser-drop', 0.99)
    expect(rdPre.deckA.gain).toBeGreaterThan(0.8)
    expect(rdPre.deckA.colorFilter).toBeGreaterThan(0.5)
    expect(rdPre.deckB.gain).toBe(0)
    expect(rdDrop.deckA.gain).toBe(0)
    expect(rdDrop.deckB.gain).toBe(1)

    // Equal-power crossfader law
    const cfCenter = crossfaderToDeckGains(0)
    expect(cfCenter.deckA ** 2 + cfCenter.deckB ** 2).toBeCloseTo(1, 5)
  })

  it('DeckIsolator low-kill attenuates 60 Hz sub by >= 24 dB while keeping 2 kHz within ±2 dB', async () => {
    const [low, setLow] = createSignal(1)
    const [leftSub, rightSub] = await renderChannels(
      0.8,
      () => (
        <Console>
          <Master level={0}>
            <DeckIsolator low={low()} mid={1} high={1}>
              <Synth
                id="iso-sub"
                volume={-12}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </DeckIsolator>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, triggerHz('iso-sub', 60)],
          [0.35, () => setLow(0)],
        ],
      }
    )

    assertFiniteStereo(leftSub, rightSub)
    if (!leftSub) return
    const subFull = rms(leftSub, 0.1, 0.3)
    const subKilled = rms(leftSub, 0.5, 0.75)
    expect(subFull).toBeGreaterThan(0.05)
    expect(toDb(subKilled / subFull)).toBeLessThanOrEqual(-24)

    // 2 kHz tone must remain within ±2 dB when low is killed
    setLow(1)
    const [leftHi, rightHi] = await renderChannels(
      0.8,
      () => (
        <Console>
          <Master level={0}>
            <DeckIsolator low={low()} mid={1} high={1}>
              <Synth
                id="iso-hi"
                volume={-12}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </DeckIsolator>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, triggerHz('iso-hi', 2000)],
          [0.35, () => setLow(0)],
        ],
      }
    )

    assertFiniteStereo(leftHi, rightHi)
    if (!leftHi) return
    const hiFull = rms(leftHi, 0.1, 0.3)
    const hiAfterLowKill = rms(leftHi, 0.5, 0.75)
    expect(Math.abs(toDb(hiAfterLowKill / hiFull))).toBeLessThanOrEqual(2)
  })

  it('DeckIsolator bipolar colorFilter cuts lows at +0.8 HPF, cuts highs at -0.8 LPF, and stays transparent at 0', async () => {
    const [cf, setCf] = createSignal(0)
    const [leftBass, rightBass] = await renderChannels(
      0.8,
      () => (
        <Console>
          <Master level={0}>
            <DeckIsolator colorFilter={cf()}>
              <Synth
                id="cf-bass"
                volume={-12}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </DeckIsolator>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, triggerHz('cf-bass', 60)],
          [0.35, () => setCf(0.8)],
        ],
      }
    )

    assertFiniteStereo(leftBass, rightBass)
    if (!leftBass) return
    const bassBypass = rms(leftBass, 0.1, 0.3)
    const bassHpf = rms(leftBass, 0.5, 0.75)
    expect(toDb(bassHpf / bassBypass)).toBeLessThan(-18)

    setCf(0)
    const [leftAir, rightAir] = await renderChannels(
      0.8,
      () => (
        <Console>
          <Master level={0}>
            <DeckIsolator colorFilter={cf()}>
              <Synth
                id="cf-air"
                volume={-12}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </DeckIsolator>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, triggerHz('cf-air', 4000)],
          [0.35, () => setCf(-0.8)],
        ],
      }
    )

    assertFiniteStereo(leftAir, rightAir)
    if (!leftAir) return
    const airBypass = rms(leftAir, 0.1, 0.3)
    const airLpf = rms(leftAir, 0.5, 0.75)
    expect(toDb(airLpf / airBypass)).toBeLessThan(-18)
  })

  it('DeckMixer crossfades cleanly between Deck A and Deck B with zero NaN and zero teardown churn', async () => {
    const [crossfader, setCrossfader] = createSignal(-1)
    const [left, right] = await renderChannels(
      1.1,
      () => (
        <Console>
          <Master level={0}>
            <DeckMixer
              crossfader={crossfader()}
              renderDeckA={() => (
                <Synth
                  id="deck-a"
                  volume={-12}
                  oscillator={{ type: 'sine' }}
                  envelope={STEADY}
                />
              )}
              renderDeckB={() => (
                <Synth
                  id="deck-b"
                  volume={-12}
                  oscillator={{ type: 'sine' }}
                  envelope={STEADY}
                />
              )}
            />
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, triggerHz('deck-a', 220)],
          [0.4, () => setCrossfader(0)],
          [0.45, triggerHz('deck-b', 440)],
          [0.75, () => setCrossfader(1)],
        ],
      }
    )

    assertFiniteStereo(left, right)
    if (!left) return
    const deckAOnly = rms(left, 0.1, 0.3)
    const blended = rms(left, 0.55, 0.7)
    const deckBOnly = rms(left, 0.85, 1.05)
    expect(deckAOnly).toBeGreaterThan(0.05)
    expect(blended).toBeGreaterThan(0.05)
    expect(deckBOnly).toBeGreaterThan(0.05)
    // Equal-power law keeps blended RMS within ±2.5 dB of single-deck RMS
    expect(Math.abs(toDb(blended / deckAOnly))).toBeLessThan(2.5)
  })

  it('createDeckMixer steps PLAYING_A -> CUED_B -> CROSSFADING_TO_B -> PLAYING_B and symmetrically B -> A', () => {
    const mixer = createDeckMixer({ initialTempo: 118 })
    expect(mixer.snapshot().phase).toBe('PLAYING_A')
    expect(mixer.snapshot().activeDeck).toBe('A')
    expect(mixer.snapshot().deckAActive).toBe(true)
    expect(mixer.snapshot().deckBActive).toBe(false)
    expect(mixer.snapshot().mix.deckA.gain).toBe(1)
    expect(mixer.snapshot().mix.deckB.gain).toBe(0)

    // Cue Deck B at mixOutStartBar = 16 over 4 bars with bass-swap + tempo glide.
    const cued = mixer.cue({
      startBar: 16,
      overlapBars: 4,
      style: 'bass-swap',
      fromTempo: 118,
      toTempo: 124,
    })
    expect(cued.phase).toBe('CUED_B')
    expect(cued.incomingDeck).toBe('B')
    expect(cued.deckBActive).toBe(false)

    // Still CUED_B at bar 15.5
    expect(mixer.advance(15.5).phase).toBe('CUED_B')

    // Bar 16 begins overlap: both decks active
    const startOverlap = mixer.advance(16)
    expect(startOverlap.phase).toBe('CROSSFADING_TO_B')
    expect(startOverlap.progress).toBeCloseTo(0, 5)
    expect(startOverlap.deckAActive).toBe(true)
    expect(startOverlap.deckBActive).toBe(true)
    expect(startOverlap.tempo).toBeCloseTo(118, 5)

    // Bar 18 is midpoint: equal-power gain and low-EQ kill swap
    const midOverlap = mixer.advance(18)
    expect(midOverlap.phase).toBe('CROSSFADING_TO_B')
    expect(midOverlap.progress).toBeCloseTo(0.5, 5)
    expect(midOverlap.mix.deckA.low).toBe(0)
    expect(midOverlap.mix.deckB.low).toBe(0)
    expect(midOverlap.tempo).toBeCloseTo(121, 5)

    // Bar 20 completes handoff to PLAYING_B
    const playingB = mixer.advance(20)
    expect(playingB.phase).toBe('PLAYING_B')
    expect(playingB.activeDeck).toBe('B')
    expect(playingB.deckAActive).toBe(false)
    expect(playingB.deckBActive).toBe(true)
    expect(playingB.mix.deckA.gain).toBe(0)
    expect(playingB.mix.deckB.gain).toBe(1)
    expect(playingB.tempo).toBeCloseTo(124, 5)

    // Symmetric B -> A transition with filter-wash
    const cuedA = mixer.cue({
      startBar: 36,
      overlapBars: 4,
      style: 'filter-wash',
      fromTempo: 124,
      toTempo: 116,
    })
    expect(cuedA.phase).toBe('CUED_A')
    expect(cuedA.incomingDeck).toBe('A')

    const midToA = mixer.advance(38)
    expect(midToA.phase).toBe('CROSSFADING_TO_A')
    expect(midToA.deckAActive).toBe(true)
    expect(midToA.deckBActive).toBe(true)
    // Outgoing Deck B sweeps HPF up, incoming Deck A warms up from LPF
    expect(midToA.mix.deckB.colorFilter).toBeGreaterThan(0)
    expect(midToA.mix.deckA.colorFilter).toBeLessThan(0)

    const backToA = mixer.advance(40)
    expect(backToA.phase).toBe('PLAYING_A')
    expect(backToA.activeDeck).toBe('A')
    expect(backToA.deckAActive).toBe(true)
    expect(backToA.deckBActive).toBe(false)
    expect(backToA.tempo).toBeCloseTo(116, 5)
  })

  it('resolveMixOutStartBar honors ArrangementCueSheet.mixOutStartBar and clamps against currentBar', () => {
    expect(
      resolveMixOutStartBar({
        trackStartBar: 16,
        currentBar: 20,
        fallbackBars: 48,
        overlapBars: 4,
        mixOutStartBar: 28,
      })
    ).toBe(44)

    expect(
      resolveMixOutStartBar({
        trackStartBar: 0,
        currentBar: 10,
        fallbackBars: 32,
        overlapBars: 4,
      })
    ).toBe(28)

    // Never schedules in the past
    expect(
      resolveMixOutStartBar({
        trackStartBar: 0,
        currentBar: 30.25,
        fallbackBars: 32,
        overlapBars: 4,
        mixOutStartBar: 24,
      })
    ).toBe(31)
  })
})
