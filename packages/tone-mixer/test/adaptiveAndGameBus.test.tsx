import { renderChannels, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import { disposeNode } from '@heygrady/tone-core/nodes'
import { createSignal, onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { peak, rms } from '../../../test/levels.ts'
import {
  computeDuganGains,
  Console,
  createStemRider,
  GameMixBus,
  iso226ContourDb,
  Master,
  PauseMuffle,
} from '../src/index.js'

const STEADY = { attack: 0.002, decay: 0, sustain: 1, release: 0.01 }

const trigger =
  (id: string, note = 'A4') =>
  () =>
    InstrumentRegistry.get(id)?.triggerAttack(note)

describe('GameMixBus & PauseMuffle', () => {
  it('smoothly muffles and restores music on PauseMuffle without interrupting playback', async () => {
    const [paused, setPaused] = createSignal(false)
    const [left] = await renderChannels(
      1.4,
      () => (
        <Console>
          <Master level={0}>
            <PauseMuffle paused={paused()} glideSeconds={0.12}>
              <Synth
                id="pause-osc"
                volume={-10}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </PauseMuffle>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('pause-osc', 'A4')], // 440 Hz + rich harmonics > 650 Hz
          [0.35, () => setPaused(true)],
          [0.85, () => setPaused(false)],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    const activeRms = rms(left, 0.1, 0.3)
    const pausedRms = rms(left, 0.6, 0.8)
    const resumedRms = rms(left, 1.1, 1.32)

    expect(activeRms).toBeGreaterThan(0.05)
    // Paused muffle drops both gain (-5 dB = 0.56x) and harmonics above 650 Hz
    expect(pausedRms).toBeLessThan(activeRms * 0.6)
    // Unpausing restores original energy smoothly
    expect(resumedRms).toBeGreaterThan(activeRms * 0.85)
    expect(peak(left, 0, 1.4)).toBeLessThanOrEqual(1.0)
  })

  it('ducks music cleanly on transient SFX bursts in GameMixBus and recovers smoothly', async () => {
    const [left] = await renderChannels(
      1.2,
      () => {
        const sfxBus = new Tone.Gain(1)
        const sfxBurst = new Tone.Synth({
          oscillator: { type: 'square' },
          envelope: { attack: 0.002, decay: 0.08, sustain: 0, release: 0.01 },
        })
        sfxBurst.connect(sfxBus)
        const { transport } = Tone.getContext()
        transport.schedule((at) => {
          sfxBurst.triggerAttackRelease('C5', 0.08, at, 1)
        }, 0.35)
        onCleanup(() => {
          disposeNode(sfxBurst)
          disposeNode(sfxBus)
        })
        return (
          <Console>
            <Master level={0}>
              <GameMixBus
                paused={false}
                duckBy={sfxBus}
                duckDepthDb={8}
                duckAttack={0.008}
                duckRelease={0.22}
                duckThreshold={0.05}
              >
                <Synth
                  id="music-osc"
                  volume={-12}
                  oscillator={{ type: 'sawtooth' }}
                  envelope={STEADY}
                />
              </GameMixBus>
            </Master>
          </Console>
        )
      },
      {
        events: [[0.02, trigger('music-osc', 'A3')]],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    const beforeRms = rms(left, 0.12, 0.3)
    const duringDuckRms = rms(left, 0.37, 0.46)
    const recoveredRms = rms(left, 0.95, 1.15)

    expect(beforeRms).toBeGreaterThan(0.03)
    // Fast-attack ducking pulls music down immediately on the 0.35s transient
    expect(duringDuckRms).toBeLessThan(beforeRms * 0.72)
    // Smooth recovery brings music back near nominal
    expect(recoveredRms).toBeGreaterThan(duringDuckRms * 1.25)
    expect(peak(left, 0, 1.2)).toBeLessThanOrEqual(1.0)
  })
})

describe('adaptive DSP control primitives', () => {
  it('converges createStemRider cleanly with deadband, silence gate, and anti-windup clamp', () => {
    const rider = createStemRider({
      targetLufs: -18,
      maxBoostDb: 4.5,
      maxCutDb: 4.5,
      deadbandDb: 0.75,
      kp: 0.35,
      ki: 0.55,
    })

    // Closed-loop simulation: stem is 4 dB too loud (-14 LUFS raw)
    const rawStemLufs = -14
    let trim = 0
    for (let i = 0; i < 120; i++) {
      trim = rider.step(rawStemLufs + trim, 0.1)
    }
    const finalLufs = rawStemLufs + trim
    expect(Math.abs(finalLufs - -18)).toBeLessThanOrEqual(0.85)
    expect(trim).toBeGreaterThanOrEqual(-4.5)
    expect(trim).toBeLessThanOrEqual(4.5)

    // Silence gate freezes trim during rests (no noise-floor pumping)
    const frozen = rider.gainDb()
    for (let i = 0; i < 20; i++) {
      expect(rider.step(-60, 0.1)).toBe(frozen)
    }

    // Anti-windup: severe +20 dB overload stays clamped at -4.5 dB and recovers promptly
    rider.reset()
    for (let i = 0; i < 50; i++) {
      trim = rider.step(2, 0.1)
      expect(trim).toBeGreaterThanOrEqual(-4.5)
    }
    expect(trim).toBeCloseTo(-4.5, 2)
    // Once signal drops quiet (-24 LUFS), trim starts rising immediately (no windup lag)
    const afterOne = rider.step(-24, 0.2)
    expect(afterOne).toBeGreaterThan(-4.5)
  })

  it('conserves constant-sum power in computeDuganGains and yields background stems to lead', () => {
    // Silent input passes unity
    expect(computeDuganGains([0, 0, 0])).toEqual([1, 1, 1])

    // Single active stem gets unity
    expect(computeDuganGains([0.5, 0, 0])).toEqual([1, 0, 0])

    // Equal stems split power evenly and sum to 1
    const equal = computeDuganGains([0.4, 0.4, 0.4])
    const equalSum = equal.reduce((a, b) => a + b, 0)
    expect(equalSum).toBeCloseTo(1, 6)
    for (const g of equal) expect(g).toBeCloseTo(1 / 3, 6)

    // When Lead rises (index 2), Chords (0) and Arp (1) yield proportionally
    const leadQuiet = computeDuganGains([0.3, 0.3, 0.2])
    const leadHot = computeDuganGains([0.3, 0.3, 0.9])
    expect(leadHot.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6)
    expect(leadHot[2] ?? 0).toBeGreaterThan(leadQuiet[2] ?? 0)
    expect(leadHot[0] ?? 1).toBeLessThan(leadQuiet[0] ?? 0)
    expect(leadHot[1] ?? 1).toBeLessThan(leadQuiet[1] ?? 0)
  })

  it('computes strictly monotonic bounded ISO-226 loudness contour compensation', () => {
    expect(iso226ContourDb(0)).toEqual({ lowShelfDb: 0, highShelfDb: 0 })
    expect(iso226ContourDb(-12)).toEqual({ lowShelfDb: 0, highShelfDb: 0 })

    const volumes = [-12, -18, -24, -30, -36, -42, -48]
    const contours = volumes.map((v) => iso226ContourDb(v))
    for (let i = 1; i < contours.length; i++) {
      expect(contours[i]?.lowShelfDb ?? 0).toBeGreaterThan(
        contours[i - 1]?.lowShelfDb ?? 0
      )
      expect(contours[i]?.highShelfDb ?? 0).toBeGreaterThan(
        contours[i - 1]?.highShelfDb ?? 0
      )
    }

    const quietest = iso226ContourDb(-60)
    expect(quietest.lowShelfDb).toBe(3.5)
    expect(quietest.highShelfDb).toBe(2.0)
  })
})
