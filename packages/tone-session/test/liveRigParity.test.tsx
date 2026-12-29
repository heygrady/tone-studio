import { renderChannels } from '@heygrady/solid-tone/components'
import { createPatchBay } from '@heygrady/tone-sequencer'
import { createSignal } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { RigConsole } from '../src/RigConsole.js'
import { frenchDisco, nightdrive } from '../src/rigs/index.js'
import type { Rig } from '../src/session.js'

describe('live RigConsole one-way pedalboard latches', () => {
  it('reactively mounts AutoWah and Tremolo when drifting from nightdrive to frenchDisco without error', async () => {
    const [rig, setRig] = createSignal<Rig>(nightdrive)
    const patchBay = createPatchBay()

    const [left, right] = await renderChannels(
      0.8,
      () => <RigConsole rig={rig()} patchBay={patchBay} tempo={120} />,
      {
        events: [
          [
            0.05,
            () => {
              patchBay.play({
                kind: 'on',
                part: 'arp',
                note: 64,
                at: 0.05,
                loudness: 96,
              })
              patchBay.play({
                kind: 'on',
                part: 'chords',
                note: 60,
                at: 0.05,
                loudness: 90,
              })
            },
          ],
          [0.25, () => setRig(frenchDisco)],
          [
            0.35,
            () => {
              patchBay.play({
                kind: 'on',
                part: 'arp',
                note: 67,
                at: 0.35,
                loudness: 96,
              })
              patchBay.play({
                kind: 'on',
                part: 'chords',
                note: 64,
                at: 0.35,
                loudness: 90,
              })
            },
          ],
        ],
      }
    )

    expect(left).toBeDefined()
    expect(right).toBeDefined()
    if (!left || !right) return

    let postSwitchEnergy = 0
    const startIdx = Math.floor(left.length * 0.45)
    for (let i = 0; i < left.length; i++) {
      expect(Number.isFinite(left[i])).toBe(true)
      expect(Number.isFinite(right[i])).toBe(true)
      if (i >= startIdx) {
        postSwitchEnergy += (left[i] ?? 0) ** 2 + (right[i] ?? 0) ** 2
      }
    }
    expect(postSwitchEnergy).toBeGreaterThan(1e-4)
  }, 15_000)
})
