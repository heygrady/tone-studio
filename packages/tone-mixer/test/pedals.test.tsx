import { renderChannels, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import { createSignal } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { peak, rms } from '../../../test/levels.ts'
import {
  AutoWah,
  type AutoWahMode,
  Console,
  Master,
  Overdrive,
  type OverdriveMode,
  Phaser,
  Rotary,
  type RotarySpeed,
  TapeDelay,
  Tremolo,
} from '../src/index.js'

const STEADY = { attack: 0.002, decay: 0, sustain: 1, release: 0.01 }

const trigger =
  (id: string, note = 'A3') =>
  () =>
    InstrumentRegistry.get(id)?.triggerAttack(note)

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

describe('classic 6-pedal zero-churn stompbox pedalboard', () => {
  it('Overdrive switches ts <-> muff cleanly with transparent wet:0 and unity RMS', async () => {
    const [wet, setWet] = createSignal(0)
    const [mode, setMode] = createSignal<OverdriveMode>('ts')
    const [left, right] = await renderChannels(
      1.2,
      () => (
        <Console>
          <Master level={0}>
            <Overdrive mode={mode()} drive={0.65} tone={0.6} wet={wet()}>
              <Synth
                id="od-osc"
                volume={-12}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </Overdrive>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('od-osc', 'A3')],
          [0.35, () => setWet(0.8)],
          [0.75, () => setMode('muff')],
        ],
      }
    )

    assertFiniteStereo(left, right)
    if (!left) return
    const dryRms = rms(left, 0.1, 0.3)
    const tsRms = rms(left, 0.48, 0.7)
    const muffRms = rms(left, 0.9, 1.15)
    expect(dryRms).toBeGreaterThan(0.05)
    expect(Math.abs(toDb(tsRms / dryRms))).toBeLessThan(3.5)
    expect(Math.abs(toDb(muffRms / dryRms))).toBeLessThan(3.5)
    expect(peak(left, 0.05, 1.15)).toBeLessThan(0.95)
  })

  it('Phaser renders bounded 4-stage sweep with transparent wet:0 and no runaway feedback', async () => {
    const [wet, setWet] = createSignal(0)
    const [left, right] = await renderChannels(
      0.9,
      () => (
        <Console>
          <Master level={0}>
            <Phaser rate={1.2} depth={0.7} feedback={0.95} wet={wet()}>
              <Synth
                id="ph-osc"
                volume={-12}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </Phaser>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('ph-osc', 'E3')],
          [0.35, () => setWet(0.75)],
        ],
      }
    )

    assertFiniteStereo(left, right)
    if (!left) return
    const dryRms = rms(left, 0.1, 0.3)
    const wetRms = rms(left, 0.5, 0.85)
    expect(Math.abs(toDb(wetRms / dryRms))).toBeLessThan(3.0)
    expect(peak(left, 0.05, 0.85)).toBeLessThan(0.95)
  })

  it('Rotary ramps smoothly slow -> fast with stereo swirl and unity blend', async () => {
    const [speed, setSpeed] = createSignal<RotarySpeed>('slow')
    const [wet, setWet] = createSignal(0)
    const [left, right] = await renderChannels(
      1.2,
      () => (
        <Console>
          <Master level={0}>
            <Rotary speed={speed()} depth={0.75} wet={wet()}>
              <Synth
                id="rot-osc"
                volume={-12}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </Rotary>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('rot-osc', 'A4')],
          [0.3, () => setWet(1)],
          [0.65, () => setSpeed('fast')],
        ],
      }
    )

    assertFiniteStereo(left, right)
    if (!left || !right) return
    const dryRms = rms(left, 0.1, 0.28)
    const wetL = rms(left, 0.75, 1.15)
    const wetR = rms(right, 0.75, 1.15)
    const stereoWetRms = Math.sqrt((wetL * wetL + wetR * wetR) / 2)
    const diffDb = toDb(stereoWetRms / dryRms)
    expect(diffDb).toBeGreaterThan(-2.5)
    expect(diffDb).toBeLessThan(2.5)
    // Stereo horn pan creates L/R difference.
    let diff = 0
    for (let i = Math.floor(left.length * 0.6); i < left.length; i++) {
      diff += Math.abs((left[i] ?? 0) - (right[i] ?? 0))
    }
    expect(diff).toBeGreaterThan(1)
  })

  it('AutoWah sweeps cleanly on envelope with bounded Q and unity gain', async () => {
    const [wet, setWet] = createSignal(0)
    const [left, right] = await renderChannels(
      0.9,
      () => (
        <Console>
          <Master level={0}>
            <AutoWah sensitivity={0.7} q={12} octaves={2.5} wet={wet()}>
              <Synth
                id="aw-osc"
                volume={-12}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </AutoWah>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('aw-osc', 'A3')],
          [0.35, () => setWet(0.8)],
        ],
      }
    )

    assertFiniteStereo(left, right)
    if (!left) return
    const dryRms = rms(left, 0.1, 0.3)
    const wetRms = rms(left, 0.5, 0.85)
    expect(wetRms).toBeGreaterThan(dryRms * 0.4)
    expect(peak(left, 0.05, 0.85)).toBeLessThan(0.95)
  })

  it('AutoWah honors lowpass and bandpass modes at realistic -20 dBFS studio stem level within ±2.0 dB', async () => {
    for (const mode of [
      'lowpass',
      'bandpass',
    ] as const satisfies readonly AutoWahMode[]) {
      const [wet, setWet] = createSignal(0)
      const [left, right] = await renderChannels(
        0.9,
        () => (
          <Console>
            <Master level={0}>
              <AutoWah
                mode={mode}
                baseFrequency={320}
                sensitivity={0.65}
                q={3.0}
                octaves={2.5}
                wet={wet()}
              >
                <Synth
                  id={`aw-${mode}`}
                  volume={-20}
                  oscillator={{ type: 'sawtooth' }}
                  envelope={STEADY}
                />
              </AutoWah>
            </Master>
          </Console>
        ),
        {
          events: [
            [0.02, trigger(`aw-${mode}`, 'A3')],
            [0.35, () => setWet(0.55)],
          ],
        }
      )

      assertFiniteStereo(left, right)
      if (!left) return
      const dryRms = rms(left, 0.1, 0.3)
      const wetRms = rms(left, 0.5, 0.85)
      expect(dryRms).toBeGreaterThan(0.02)
      const diffDb = toDb(wetRms / dryRms)
      expect(diffDb, `AutoWah(${mode}) RMS drift`).toBeGreaterThan(-2.0)
      expect(diffDb, `AutoWah(${mode}) RMS drift`).toBeLessThan(2.0)
      expect(peak(left, 0.05, 0.85)).toBeLessThan(0.95)
    }
  })

  it('Tremolo supports mono and stereo modes with unity RMS compensation', async () => {
    const [stereo, setStereo] = createSignal(false)
    const [wet, setWet] = createSignal(0)
    const [left, right] = await renderChannels(
      1.2,
      () => (
        <Console>
          <Master level={0}>
            <Tremolo rate={6} depth={0.7} stereo={stereo()} wet={wet()}>
              <Synth
                id="tr-osc"
                volume={-12}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </Tremolo>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('tr-osc', 'A3')],
          [0.3, () => setWet(1)],
          [0.7, () => setStereo(true)],
        ],
      }
    )

    assertFiniteStereo(left, right)
    if (!left || !right) return
    const dryRms = rms(left, 0.1, 0.28)
    const monoWetRms = rms(left, 0.38, 0.68)
    const stereoWetRms = rms(left, 0.78, 1.15)
    expect(Math.abs(toDb(monoWetRms / dryRms))).toBeLessThan(2.5)
    expect(Math.abs(toDb(stereoWetRms / dryRms))).toBeLessThan(2.5)
  })

  it('TapeDelay tracks dotted-8th tempo changes with bounded feedback', async () => {
    const [tempo, setTempo] = createSignal(120)
    const [wet, setWet] = createSignal(0)
    const [left, right] = await renderChannels(
      1.2,
      () => (
        <Console>
          <Master level={0}>
            <TapeDelay
              tempo={tempo()}
              subdivision="8n."
              feedback={0.95}
              toneHz={2600}
              wet={wet()}
            >
              <Synth
                id="td-osc"
                volume={-12}
                oscillator={{ type: 'triangle' }}
                envelope={STEADY}
              />
            </TapeDelay>
          </Master>
        </Console>
      ),
      {
        events: [
          [0.02, trigger('td-osc', 'A4')],
          [0.3, () => setWet(0.5)],
          [0.65, () => setTempo(96)],
        ],
      }
    )

    assertFiniteStereo(left, right)
    if (!left) return
    const dryRms = rms(left, 0.1, 0.28)
    const wetRms = rms(left, 0.75, 1.15)
    expect(Math.abs(toDb(wetRms / dryRms))).toBeLessThan(3.0)
    expect(peak(left, 0.05, 1.15)).toBeLessThan(0.95)
  })
})
