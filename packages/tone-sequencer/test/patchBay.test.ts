import type { Midi } from '@heygrady/tone-midi'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createPatchBay, type Playable } from '../src/createPatchBay.js'

const makeRecorder = () => {
  const events: Midi[] = []
  const playable: Playable = {
    play: (midi) => {
      events.push(midi)
    },
  }
  return { events, playable }
}

const noteOn = (part: Midi['part'], note: number, at = 0): Midi => ({
  kind: 'on',
  part,
  note,
  loudness: 100,
  at,
})

describe('createPatchBay', () => {
  it('routes MIDI to a single plugged instrument and stops after unplug', () => {
    const bay = createPatchBay()
    const lead = makeRecorder()
    const unplug = bay.plug('lead', lead.playable)

    const first = noteOn('lead', 69, 0)
    bay.play(first)
    bay.play(noteOn('bass', 45, 0.25))

    expect(lead.events).toEqual([first])

    unplug()
    unplug() // safe to call twice
    bay.play(noteOn('lead', 72, 0.5))
    expect(lead.events).toEqual([first])
  })

  it('fans out MIDI to multiple instruments on the same part and unplugs individually', () => {
    const bay = createPatchBay()
    const synth = makeRecorder()
    const strings = makeRecorder()
    const bell = makeRecorder()

    const unplugSynth = bay.plug('chords', synth.playable)
    const unplugStrings = bay.plug('chords', strings.playable)
    const unplugBell = bay.plug('chords', bell.playable)

    const e1 = noteOn('chords', 60, 0)
    bay.play(e1)
    expect(synth.events).toEqual([e1])
    expect(strings.events).toEqual([e1])
    expect(bell.events).toEqual([e1])

    // Unplugging the middle layer leaves the others playing untouched.
    unplugStrings()
    const e2 = noteOn('chords', 64, 0.5)
    bay.play(e2)
    expect(synth.events).toEqual([e1, e2])
    expect(strings.events).toEqual([e1])
    expect(bell.events).toEqual([e1, e2])

    // Unplugging the remaining layers silences the part completely.
    unplugSynth()
    unplugBell()
    bay.play(noteOn('chords', 67, 1))
    expect(synth.events).toEqual([e1, e2])
    expect(strings.events).toEqual([e1])
    expect(bell.events).toEqual([e1, e2])
  })

  it('isolates failures so a broken instrument does not block siblings on the same part', () => {
    const bay = createPatchBay()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken: Playable = {
      play: () => {
        throw new Error('boom')
      },
    }
    const healthy = makeRecorder()

    bay.plug('lead', broken)
    bay.plug('lead', healthy.playable)

    const e1 = noteOn('lead', 64, 0)
    const e2 = noteOn('lead', 67, 0.25)
    bay.play(e1)
    bay.play(e2)

    expect(healthy.events).toEqual([e1, e2])
    // Logs each broken instrument only once.
    expect(errorSpy).toHaveBeenCalledTimes(1)
    errorSpy.mockRestore()
  })

  it('does not fan out across different parts', () => {
    const bay = createPatchBay()
    const bass = makeRecorder()
    const arp = makeRecorder()
    bay.plug('bass', bass.playable)
    bay.plug('arp', arp.playable)

    const bassEvent = noteOn('bass', 40, 0)
    bay.play(bassEvent)
    expect(bass.events).toEqual([bassEvent])
    expect(arp.events).toEqual([])
  })

  it('supports read-only tap listeners and allNotesOff panic cleanup', () => {
    const bay = createPatchBay()
    const lead = makeRecorder()
    const bass = makeRecorder()
    const tapped: Midi[] = []

    bay.plug('lead', lead.playable)
    bay.plug('bass', bass.playable)
    const untap = bay.tap((midi) => tapped.push(midi))

    const on1 = noteOn('lead', 64, 0)
    const on2 = noteOn('bass', 40, 0.1)
    bay.play(on1)
    bay.play(on2)
    bay.allNotesOff(0.5)

    expect(tapped).toHaveLength(4)
    expect(lead.events).toEqual([
      on1,
      { kind: 'off', part: 'lead', at: 0.5, note: 64 },
    ])
    expect(bass.events).toEqual([
      on2,
      { kind: 'off', part: 'bass', at: 0.5, note: 40 },
    ])

    untap()
    bay.play(noteOn('lead', 67, 1))
    expect(tapped).toHaveLength(4)
  })
})
