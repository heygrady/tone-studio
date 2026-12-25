import { type Accessor, flush } from 'solid-js'
import * as Tone from 'tone'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '../../../test/mount.ts'
import { AudioRoot, useAudioStarted } from '../src/components.js'

let unmount = () => {}
afterEach(() => unmount())

describe('AudioRoot', () => {
  it('schedules events with the given look-ahead', () => {
    unmount = mount(() => (
      <AudioRoot latencyHint="interactive" lookAhead={0.01} />
    ))

    expect(Tone.getContext().lookAhead).toBe(0.01)
  })

  it('reports when the browser starts and suspends audio', () => {
    let started: Accessor<boolean> = () => false
    const Status = () => {
      started = useAudioStarted()
      return null
    }
    unmount = mount(() => (
      <AudioRoot latencyHint="interactive">
        <Status />
      </AudioRoot>
    ))

    const context = Tone.getContext()
    const state = vi.spyOn(context, 'state', 'get')
    state.mockReturnValue('running')
    context.rawContext.dispatchEvent(new Event('statechange'))
    flush()
    expect(started()).toBe(true)
    state.mockReturnValue('suspended')
    context.rawContext.dispatchEvent(new Event('statechange'))
    flush()
    expect(started()).toBe(false)
  })
})
