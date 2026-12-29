import { renderChannels } from '@heygrady/solid-tone/components'
import { EFFECT_NOTES } from '@heygrady/tone-rack/profiles'
import { createPatchBay } from '@heygrady/tone-sequencer'
import { describe, expect, it } from 'vite-plus/test'
import { rms } from '../../../test/levels.ts'
import { RigConsole } from '../src/RigConsole.js'
import { frenchDisco, nightdrive, spaceProg } from '../src/rigs/index.js'

describe('RigConsole SSL solo/mute for split effects and soloSafe delay return', () => {
  it('wires disco-sweep on frenchDisco and prog-wash on spaceProg', () => {
    expect(frenchDisco.parts.effects?.profile).toBe('disco-sweep')
    expect(spaceProg.parts.effects?.profile).toBe('prog-wash')
  })

  it('silences both air and sub outputs when effects is muted, and plays both when effects is soloed even while muted', async () => {
    const renderFx = async (
      mutedParts: ReadonlySet<string>,
      soloPart: string | null
    ) => {
      const patchBay = createPatchBay()
      const [left] = await renderChannels(
        0.6,
        () => (
          <RigConsole
            rig={nightdrive}
            tempo={120}
            patchBay={patchBay}
            mutedParts={mutedParts}
            soloPart={soloPart}
          />
        ),
        {
          events: [
            [
              0.05,
              () => {
                patchBay.play({
                  kind: 'on',
                  part: 'effects',
                  note: EFFECT_NOTES.boom,
                  at: 0.05,
                  loudness: 110,
                })
                patchBay.play({
                  kind: 'on',
                  part: 'effects',
                  note: EFFECT_NOTES.impact,
                  at: 0.05,
                  loudness: 110,
                })
              },
            ],
          ],
        }
      )
      return left ? rms(left, 0.06, 0.5) : 0
    }

    const mutedRms = await renderFx(new Set(['effects']), null)
    const soloedWhileMutedRms = await renderFx(new Set(['effects']), 'effects')
    expect(mutedRms).toBeLessThan(1e-3)
    expect(soloedWhileMutedRms).toBeGreaterThan(0.01)
  })

  it('preserves soloSafe Ping-Pong Delay return tail when soloing lead', async () => {
    const patchBay = createPatchBay()
    const [left, right] = await renderChannels(
      1.2,
      () => (
        <RigConsole
          rig={nightdrive}
          tempo={120}
          patchBay={patchBay}
          soloPart="lead"
        />
      ),
      {
        events: [
          [
            0.05,
            () => {
              patchBay.play({
                kind: 'on',
                part: 'lead',
                note: 69,
                at: 0.05,
                loudness: 110,
              })
            },
          ],
          [
            0.18,
            () => {
              patchBay.play({
                kind: 'off',
                part: 'lead',
                note: 69,
                at: 0.18,
              })
            },
          ],
        ],
      }
    )

    expect(left).toBeDefined()
    expect(right).toBeDefined()
    if (!left || !right) return
    // Delay return at 120 BPM (3 steps = 0.375s) should still carry audible echo in 0.55..1.1s!
    const tailRms = Math.max(rms(left, 0.55, 1.1), rms(right, 0.55, 1.1))
    expect(tailRms).toBeGreaterThan(1e-3)
  })
})
