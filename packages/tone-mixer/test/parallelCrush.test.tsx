import { renderChannels, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import { createSignal } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { peak, rms } from '../../../test/levels.ts'
import { Console, Master, ParallelCrush } from '../src/index.js'

const STEADY = { attack: 0.002, decay: 0, sustain: 1, release: 0.01 }

describe('ParallelCrush NY compression makeup gain', () => {
  it('keeps dry at unity and produces >= unity RMS at crush = 0.3 vs crush = 0 (never quieter)', async () => {
    const [crush, setCrush] = createSignal(0)
    const [left] = await renderChannels(
      0.8,
      () => (
        <Console>
          <Master level={0}>
            <ParallelCrush crush={crush()}>
              <Synth
                id="crush-test-osc"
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
          [
            0.02,
            () => InstrumentRegistry.get('crush-test-osc')?.triggerAttack('A2'),
          ],
          [0.35, () => setCrush(0.3)],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return

    const dryRms = rms(left, 0.1, 0.3)
    const crushedRms = rms(left, 0.5, 0.75)
    expect(dryRms).toBeGreaterThan(0.01)
    expect(crushedRms).toBeGreaterThanOrEqual(dryRms)
    expect(peak(left, 0.5, 0.75)).toBeLessThan(0.98)
  })
})
