import { createSignal, flush } from 'solid-js'
import { afterEach, describe, expect, test } from 'vite-plus/test'
import { mount } from '../../../../test/mount.ts'
import {
  createInstrument,
  createSource,
  InstrumentRegistry,
  SourceRegistry,
} from '../../src/primitives/index.js'
import {
  createMockInstrument,
  createMockPolySynth,
  createMockSource,
} from '../helpers/mocks.js'

let unmount = () => {}

afterEach(() => {
  unmount()
  InstrumentRegistry.clear()
  SourceRegistry.clear()
})

describe('createInstrument', () => {
  const mountInstrument = (
    instrument = createMockInstrument(),
    canRespond?: () => boolean
  ) => {
    unmount = mount(() => {
      createInstrument(
        { id: 'synth' },
        { factory: () => instrument, ...(canRespond && { canRespond }) }
      )
    })
    return instrument
  }

  test('can be found by ID until it unmounts', () => {
    mountInstrument()
    expect(InstrumentRegistry.has('synth')).toBe(true)

    unmount()
    expect(InstrumentRegistry.has('synth')).toBe(false)
    expect(InstrumentRegistry.get('synth')).toBeUndefined()
  })

  test('follows its ID', () => {
    const [id, setId] = createSignal('lead')
    unmount = mount(() => {
      createInstrument(
        {
          get id() {
            return id()
          },
        },
        { factory: createMockInstrument }
      )
    })
    setId('bass')
    flush()

    expect(InstrumentRegistry.getIds()).toEqual(['bass'])
  })

  test('disposes its node when it unmounts', () => {
    const { dispose } = mountInstrument()
    expect(dispose).not.toHaveBeenCalled()

    unmount()
    expect(dispose).toHaveBeenCalledOnce()
  })

  test('can release all notes when it is polyphonic', () => {
    const synth = createMockPolySynth()
    unmount = mount(() => {
      createInstrument(
        { id: 'poly' },
        { polyphonic: true, factory: () => synth }
      )
    })
    InstrumentRegistry.get('poly')?.releaseAll()

    expect(synth.releaseAll).toHaveBeenCalledOnce()
  })

  test('plays nothing while it cannot respond', () => {
    let ready = false
    const { triggerAttack } = mountInstrument(undefined, () => ready)
    const control = InstrumentRegistry.get('synth')

    control?.triggerAttack('C4')
    expect(triggerAttack).not.toHaveBeenCalled()

    ready = true
    control?.triggerAttack('C4')
    expect(triggerAttack).toHaveBeenCalledOnce()
  })

  test('reads and changes a signal of its node', () => {
    mountInstrument()
    const control = InstrumentRegistry.get('synth')

    control?.setParam('volume', -12)
    expect(control?.getParam('volume')).toBe(-12)
  })
})

describe('createSource', () => {
  const mountSource = (autoStart = false) => {
    const source = createMockSource()
    unmount = mount(() => {
      createSource({ id: 'osc', autoStart }, { factory: () => source })
    })
    return source
  }

  test('can be found by ID until it unmounts', () => {
    mountSource()
    expect(SourceRegistry.has('osc')).toBe(true)

    unmount()
    expect(SourceRegistry.has('osc')).toBe(false)
    expect(SourceRegistry.get('osc')).toBeUndefined()
  })

  test('stops and disposes its node when it unmounts', () => {
    const { stop, dispose } = mountSource()
    expect(stop).not.toHaveBeenCalled()
    expect(dispose).not.toHaveBeenCalled()

    unmount()
    expect(stop).toHaveBeenCalledOnce()
    expect(dispose).toHaveBeenCalledOnce()
  })

  test('starts by itself only when asked', () => {
    expect(mountSource().start).not.toHaveBeenCalled()
    unmount()
    expect(mountSource(true).start).toHaveBeenCalledOnce()
  })

  test('reads and changes a signal of its node', () => {
    mountSource()
    const control = SourceRegistry.get('osc')

    control?.setParam('frequency', 880)
    expect(control?.getParam('frequency')).toBe(880)
  })
})
