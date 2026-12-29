import type { ChannelInsert } from '@heygrady/tone-session'
import { describe, expect, it } from 'vite-plus/test'
import {
  describePedal,
  INSERT_SIGNAL_ORDER,
  orderInserts,
  sourceJackLabel,
} from './pedalboard.js'

describe('DawRack pedalboard signal order & stompbox metadata', () => {
  it('orders inserts to match ChannelFxRack DSP execution chain', () => {
    expect(INSERT_SIGNAL_ORDER).toEqual([
      'autowah',
      'overdrive',
      'distortion',
      'phaser',
      'chorus',
      'rotary',
      'tremolo',
      'tapedelay',
      'lowpass',
      'highpass',
    ])

    // Scrambled Space-Prog Gilmour lead + Disco chain
    const scrambled: readonly ChannelInsert[] = [
      { type: 'highpass', frequency: 180, Q: 0.7 },
      {
        type: 'tapedelay',
        steps: 3,
        subdivision: '8n.',
        feedback: 0.42,
        toneHz: 2600,
        wet: 0.38,
      },
      {
        type: 'phaser',
        frequency: 0.22,
        octaves: 2.0,
        baseFrequency: 260,
        feedback: 0.3,
        wet: 0.32,
      },
      { type: 'overdrive', mode: 'muff', drive: 0.52, tone: 0.55, wet: 0.62 },
      {
        type: 'autowah',
        mode: 'bandpass',
        baseFrequency: 320,
        sensitivity: 0.65,
        Q: 3.0,
        wet: 0.55,
      },
      { type: 'lowpass', frequency: 6800, Q: 0.7 },
    ]

    const ordered = orderInserts(scrambled)
    expect(ordered.map((i) => i.type)).toEqual([
      'autowah',
      'overdrive',
      'phaser',
      'tapedelay',
      'lowpass',
      'highpass',
    ])
  })

  it('formats color-coded studio stompbox metadata for every insert family', () => {
    const muff = describePedal({
      type: 'overdrive',
      mode: 'muff',
      drive: 0.52,
      tone: 0.55,
      wet: 0.62,
    })
    expect(muff.name).toBe('MUFF')
    expect(muff.param).toBe('52%')
    expect(muff.color).toBe('#f59e0b')

    const ts = describePedal({
      type: 'overdrive',
      mode: 'ts',
      drive: 0.35,
      tone: 0.5,
      wet: 0.5,
    })
    expect(ts.name).toBe('TS DRIVE')
    expect(ts.param).toBe('35%')
    expect(ts.color).toBe('#34d399')

    const tape = describePedal({
      type: 'tapedelay',
      steps: 3,
      subdivision: '8n.',
      feedback: 0.42,
      toneHz: 2600,
      wet: 0.38,
    })
    expect(tape.name).toBe('TAPE')
    expect(tape.param).toBe('8n.')
    expect(tape.color).toBe('#38bdf8')

    const hpf = describePedal({ type: 'highpass', frequency: 180, Q: 0.7 })
    expect(hpf.name).toBe('HPF')
    expect(hpf.param).toBe('180Hz')
    expect(hpf.color).toBe('#94a3b8')

    expect(sourceJackLabel('drums')).toBe('DRUMS')
    expect(sourceJackLabel('effects')).toBe('FX')
    expect(sourceJackLabel('lead')).toBe('SYNTH')
  })
})
