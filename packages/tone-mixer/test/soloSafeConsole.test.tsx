import { renderChannels, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import { describe, expect, it } from 'vite-plus/test'
import { rms } from '../../../test/levels.ts'
import { Channel, Console, Master, Return } from '../src/index.js'

const STEADY = { attack: 0.002, decay: 0, sustain: 1, release: 0.01 }

describe('SSL unconditional solo-overrides-mute and soloSafe aux channels', () => {
  it('unmutes a muted channel when solo is engaged (SSL solo-overrides-mute)', async () => {
    const [left] = await renderChannels(
      0.5,
      () => (
        <Console>
          <Master level={0}>
            <Channel name="lead" mute={true} solo={true}>
              <Synth
                id="ssl-lead"
                volume={-6}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </Channel>
            <Channel name="pad" mute={false} solo={false}>
              <Synth
                id="ssl-pad"
                volume={-6}
                oscillator={{ type: 'triangle' }}
                envelope={STEADY}
              />
            </Channel>
          </Master>
        </Console>
      ),
      {
        events: [
          [
            0.02,
            () => {
              InstrumentRegistry.get('ssl-lead')?.triggerAttack('A4')
              InstrumentRegistry.get('ssl-pad')?.triggerAttack('A2')
            },
          ],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    expect(rms(left, 0.1, 0.45)).toBeGreaterThan(0.1)
  })

  it('keeps soloSafe aux/return channels audible while another channel is soloed', async () => {
    const [left] = await renderChannels(
      0.5,
      () => (
        <Console>
          <Master level={0}>
            <Channel name="delay" soloSafe={true} level={0}>
              <Return name="delay" />
            </Channel>
            <Channel name="lead" solo={true} sends={{ delay: 0 }}>
              <Synth
                id="safe-lead"
                volume={-6}
                oscillator={{ type: 'sine' }}
                envelope={STEADY}
              />
            </Channel>
            <Channel name="other" solo={false}>
              <Synth
                id="safe-other"
                volume={-6}
                oscillator={{ type: 'sawtooth' }}
                envelope={STEADY}
              />
            </Channel>
          </Master>
        </Console>
      ),
      {
        events: [
          [
            0.02,
            () => {
              InstrumentRegistry.get('safe-lead')?.triggerAttack('A4')
              InstrumentRegistry.get('safe-other')?.triggerAttack('C3')
            },
          ],
        ],
      }
    )

    expect(left).toBeDefined()
    if (!left) return
    // Lead + soloSafe delay return sum cleanly (~2x dry amplitude > 0.35 RMS).
    expect(rms(left, 0.1, 0.45)).toBeGreaterThan(0.3)
  })
})
