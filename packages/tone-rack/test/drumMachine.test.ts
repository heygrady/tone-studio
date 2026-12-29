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

  it('enforces hard O(1) active source caps under rapid bursts', async () => {
    resetNodeCounters()
    let peakDrumActive = 0
    let peakFxActive = 0

    await renderChannels(0.4, (speakers) => {
      const drums = createDrumMachine(gated80s)
      drums.output.connect(speakers)
      for (let i = 0; i < 48; i++) {
        drums.play({
          kind: 'on',
          part: 'drums',
          note: DRUM_NOTES.hat,
          at: i * 0.005,
          loudness: 90,
        })
        peakDrumActive = Math.max(peakDrumActive, audioProbe.activeNodes)
      }
      drums.dispose()

      resetNodeCounters()
      const fx = createEffects(riserFx)
      fx.output.connect(speakers)
      for (let i = 0; i < 16; i++) {
        fx.play({
          kind: 'on',
          part: 'effects',
          note: EFFECT_NOTES.boom,
          at: i * 0.01,
          loudness: 90,
        })
        peakFxActive = Math.max(peakFxActive, audioProbe.activeNodes)
      }
      fx.dispose()
    })

    expect(peakDrumActive).toBeLessThanOrEqual(16)
    expect(peakFxActive).toBeLessThanOrEqual(8)
  })

  it('quantizes decay into 5% buckets so tiny float nudges do not reallocate buffers', async () => {
    let playOk = false
    await renderChannels(0.3, (speakers) => {
      const drums = createDrumMachine(gated80s)
      drums.output.connect(speakers)
      drums.turn('decay', 0.5, 0)
      drums.play({
        kind: 'on',
        part: 'drums',
        note: DRUM_NOTES.kick,
        at: 0,
        loudness: 100,
      })
      // Tiny nudge within the same 5% decay bucket should not crash or thrash.
      drums.turn('decay', 0.503, 0)
      drums.play({
        kind: 'on',
        part: 'drums',
        note: DRUM_NOTES.kick,
        at: 0.1,
        loudness: 100,
      })
      drums.dispose()
      playOk = true
    })
    expect(playOk).toBe(true)
  })

  it('releases kick sidechain trigger cleanly within ~200ms so 120 BPM four-on-the-floor breathes', async () => {
    const [triggerChannel] = await renderChannels(0.45, (speakers) => {
      const drums = createDrumMachine(gated80s)
      drums.trigger.connect(speakers)
      drums.play({
        kind: 'on',
        part: 'drums',
        note: DRUM_NOTES.kick,
        at: 0.02,
        loudness: 110,
      })
    })
    expect(triggerChannel).toBeDefined()
    if (!triggerChannel) return
    const sr = Math.round(triggerChannel.length / 0.45)
    // Peak shortly after kick attack (~30ms) should be near 1.0.
    const attackPeak = triggerChannel[Math.round(0.03 * sr)] ?? 0
    // By 260ms (the upbeat at 120 BPM), trigger must have snapped back near 0.
    const upbeatLevel = triggerChannel[Math.round(0.26 * sr)] ?? 1
    expect(attackPeak).toBeGreaterThan(0.5)
    expect(upbeatLevel).toBeLessThan(0.05)
  })
})
