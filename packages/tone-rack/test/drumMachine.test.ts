import {
  audioProbe,
  renderChannels,
  resetNodeCounters,
} from '@heygrady/tone-core/nodes'
import { DRUM_NOTES } from '@heygrady/tone-midi'
import { afterEach, describe, expect, it } from 'vite-plus/test'
import { createDrumMachine } from '../src/createDrumMachine.js'
import { createEffects } from '../src/createEffects.js'
import { gated80s } from '../src/profiles/gated80s.js'
import { EFFECT_NOTES, riserFx } from '../src/profiles/riserFx.js'

describe('ToneBufferSource leak prevention', () => {
  afterEach(() => {
    resetNodeCounters()
  })

  it('disposes every drum hit ToneBufferSource on completion or machine dispose', async () => {
    resetNodeCounters()
    let created = 0
    let activeAfterDispose = -1

    await renderChannels(0.6, (speakers) => {
      const drums = createDrumMachine(gated80s)
      drums.output.connect(speakers)
      for (let i = 0; i < 12; i++) {
        drums.play({
          kind: 'on',
          part: 'drums',
          note: i % 2 === 0 ? DRUM_NOTES.kick : DRUM_NOTES.hat,
          at: i * 0.04,
          loudness: 96,
        })
      }
      created = audioProbe.createdNodes
      drums.dispose()
      activeAfterDispose = audioProbe.activeNodes
    })

    expect(created).toBeGreaterThanOrEqual(12)
    expect(activeAfterDispose).toBe(0)
  })

  it('disposes every effects ToneBufferSource on completion or effects dispose', async () => {
    resetNodeCounters()
    let created = 0
    let activeAfterDispose = -1

    await renderChannels(0.4, (speakers) => {
      const fx = createEffects(riserFx)
      fx.output.connect(speakers)
      fx.play({
        kind: 'on',
        part: 'effects',
        note: EFFECT_NOTES.boom,
        at: 0,
        loudness: 100,
      })
      fx.play({
        kind: 'on',
        part: 'effects',
        note: EFFECT_NOTES.swell,
        at: 0.1,
        loudness: 90,
      })
      created = audioProbe.createdNodes
      fx.dispose()
      activeAfterDispose = audioProbe.activeNodes
    })

    expect(created).toBeGreaterThanOrEqual(2)
    expect(activeAfterDispose).toBe(0)
  })
})
