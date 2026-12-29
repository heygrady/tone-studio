import { renderChannels, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import { createSignal } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { peak, rms } from '../../../test/levels.ts'
import {
  Console,
  ConsoleEq,
  Master,
  ParallelCrush,
  ParallelGrit,
  PreDelay,
} from '../src/index.js'

const STEADY = { attack: 0.002, decay: 0, sustain: 1, release: 0.01 }

const trigger =
  (id: string, note = 'A2') =>
  () =>
    InstrumentRegistry.get(id)?.triggerAttack(note)

describe('big-mix hardware primitives', () => {
  it('mounts ConsoleEq and boosts/cuts audio cleanly via smooth ramps', async () => {
    const [eq, setEq] = createSignal({
      lowDb: 0,
      midDb: 0,
      midHz: 1000,
      highDb: 0,
    })
    const [left] = await renderChannels(
      0.8,
      () => (
        <Console>
          <Master level={0}>
            <ConsoleEq eq={eq()}>
              <Synth
                id="eq-osc"
                volume={-12}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </ConsoleEq>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('eq-osc', 'A1')], // 55 Hz (inside 80 Hz low shelf)
          [0.35, () => setEq({ lowDb: 8, midDb: 0, midHz: 1000, highDb: 0 })],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    const flatRms = rms(left, 0.1, 0.3)
    const boostedRms = rms(left, 0.5, 0.75)
    expect(boostedRms).toBeGreaterThan(flatRms * 1.4)
  })

  it('mounts ParallelGrit, ramps 0 -> 0.8 -> 0, and stays gain-compensated', async () => {
    const [grit, setGrit] = createSignal(0)
    const [left] = await renderChannels(
      0.9,
      () => (
        <Console>
          <Master level={0}>
            <ParallelGrit grit={grit()}>
              <Synth
                id="grit-osc"
                volume={-10}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </ParallelGrit>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('grit-osc', 'A3')],
          [0.3, () => setGrit(0.8)],
          [0.6, () => setGrit(0)],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    const dryRms = rms(left, 0.1, 0.28)
    const gritRms = rms(left, 0.42, 0.58)
    const deltaDb = Math.abs(20 * Math.log10(gritRms / dryRms))
    expect(dryRms).toBeGreaterThan(0.05)
    // Gain-compensated: ramping grit 0 -> 0.8 must NOT add a +3.2 dB jump.
    expect(deltaDb).toBeLessThanOrEqual(1.2)
    expect(peak(left, 0, 0.9)).toBeLessThanOrEqual(1.0)
  })

  it('mounts ParallelCrush, ramps 0 -> 0.8 -> 0, and stays gain-compensated', async () => {
    const [crush, setCrush] = createSignal(0)
    const [left] = await renderChannels(
      0.9,
      () => (
        <Console>
          <Master level={0}>
            <ParallelCrush crush={crush()}>
              <Synth
                id="crush-osc"
                volume={-14}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </ParallelCrush>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('crush-osc', 'C3')],
          [0.3, () => setCrush(0.8)],
          [0.6, () => setCrush(0)],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    const dryRms = rms(left, 0.1, 0.28)
    const crushedRms = rms(left, 0.42, 0.58)
    const deltaDb = Math.abs(20 * Math.log10(crushedRms / dryRms))
    expect(dryRms).toBeGreaterThan(0.02)
    // Gain-compensated: ramping crush 0 -> 0.8 must NOT add a +2.6 dB jump.
    expect(deltaDb).toBeLessThanOrEqual(1.5)
    expect(peak(left, 0, 0.9)).toBeLessThanOrEqual(1.0)
  })

  it('mounts Master with tapeDrive blending smoothly at unity small-signal gain', async () => {
    const [drive, setDrive] = createSignal(0.1)
    const [left] = await renderChannels(
      0.8,
      () => (
        <Console>
          <Master level={0} tapeDrive={drive()}>
            <Synth
              id="tape-osc"
              volume={-14}
              oscillator={{ type: 'sawtooth' }}
              envelope={STEADY}
            />
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('tape-osc', 'A3')],
          [0.3, () => setDrive(0.85)],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    const dryRms = rms(left, 0.1, 0.28)
    const warmRms = rms(left, 0.45, 0.72)
    const deltaDb = Math.abs(20 * Math.log10(warmRms / dryRms))
    expect(dryRms).toBeGreaterThan(0.02)
    expect(deltaDb).toBeLessThanOrEqual(0.8)
    expect(peak(left, 0, 0.8)).toBeLessThanOrEqual(1.0)
  })

  it('mounts PreDelay cleanly and delays audio without Solid diagnostics', async () => {
    const [left] = await renderChannels(
      0.5,
      () => (
        <Console>
          <Master level={0}>
            <PreDelay seconds={0.04}>
              <Synth
                id="predelay-osc"
                volume={-10}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </PreDelay>
          </Master>
        </Console>
      ),
      {
        events: [[0.05, trigger('predelay-osc', 'A4')]],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    expect(rms(left, 0.05, 0.08)).toBeLessThan(0.01)
    expect(rms(left, 0.12, 0.4)).toBeGreaterThan(0.05)
    expect(peak(left, 0, 0.5)).toBeLessThanOrEqual(1.0)
  })
})
