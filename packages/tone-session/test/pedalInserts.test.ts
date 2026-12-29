import { describe, expect, it } from 'vite-plus/test'
import { DJ_RIGS } from '../src/rigs/index.js'
import { readSession } from '../src/session.js'

const makeSessionWithInserts = (inserts: readonly unknown[]) => ({
  tempo: 118,
  clips: [],
  rig: {
    parts: {
      lead: {
        profile: 'neon-lead',
        channel: { inserts },
      },
    },
  },
})

describe('Wave A — Stompbox Pedalboard ChannelInsertSchema', () => {
  it('validates all 6 stompbox pedal insert variants with calibrated defaults', () => {
    const result = readSession(
      makeSessionWithInserts([
        { type: 'overdrive' },
        { type: 'overdrive', mode: 'muff', drive: 0.75, tone: 0.45, wet: 0.8 },
        { type: 'phaser', feedback: 0.6 },
        { type: 'rotary', speed: 'fast' },
        { type: 'autowah', mode: 'lowpass', Q: 4.5 },
        { type: 'tremolo', stereo: false, frequency: 6 },
        { type: 'tapedelay', subdivision: '8n.', feedback: 0.55, toneHz: 2600 },
        { type: 'distortion', distortion: 0.4, wet: 0.5 },
      ])
    )
    expect(result.errors).toBeUndefined()
    const inserts = result.session?.rig.parts.lead?.channel.inserts ?? []
    expect(inserts).toHaveLength(8)
    expect(inserts[0]).toMatchObject({
      type: 'overdrive',
      mode: 'ts',
      drive: 0.35,
      tone: 0.5,
      wet: 0.4,
    })
    expect(inserts[2]).toMatchObject({ type: 'phaser', feedback: 0.6 })
    expect(inserts[3]).toMatchObject({
      type: 'rotary',
      speed: 'fast',
      depth: 0.75,
    })
    expect(inserts[4]).toMatchObject({
      type: 'autowah',
      mode: 'lowpass',
      Q: 4.5,
    })
    expect(inserts[5]).toMatchObject({
      type: 'tremolo',
      stereo: false,
      frequency: 6,
    })
    expect(inserts[6]).toMatchObject({
      type: 'tapedelay',
      subdivision: '8n.',
      feedback: 0.55,
      toneHz: 2600,
    })
  })

  it('rejects out-of-bounds pedal parameters and invalid modes', () => {
    const invalidCases: readonly unknown[][] = [
      [{ type: 'overdrive', mode: 'fuzzface' }],
      [{ type: 'phaser', feedback: 0.95 }],
      [{ type: 'rotary', speed: 'turbo' }],
      [{ type: 'autowah', Q: 14 }],
      [{ type: 'tremolo', frequency: 40 }],
      [{ type: 'tapedelay', feedback: 0.99 }],
    ]
    for (const inserts of invalidCases) {
      const result = readSession(makeSessionWithInserts(inserts))
      expect(result.session).toBeUndefined()
      expect(result.errors?.length ?? 0).toBeGreaterThan(0)
    }
  })

  it('keeps all 5 built-in DJ rigs 100% valid', () => {
    for (const rig of Object.values(DJ_RIGS)) {
      const result = readSession({ tempo: 112, clips: [], rig })
      expect(result.errors).toBeUndefined()
      expect(result.session).toBeDefined()
    }
  })
})
