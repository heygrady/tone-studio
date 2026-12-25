import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { mount } from '../../../../test/mount.ts'
import {
  createInstrument,
  createSource,
  InstrumentRegistry,
  SourceRegistry,
} from '../../src/primitives/index.js'
import { createMockInstrument, createMockSource } from '../helpers/mocks.js'

describe('Memory Leak Prevention', () => {
  afterEach(() => {
    InstrumentRegistry.clear()
    SourceRegistry.clear()
    vi.restoreAllMocks()
  })

  test('multiple create/dispose cycles do not leak', () => {
    for (let i = 0; i < 10; i++) {
      const unmount = mount(() => {
        createInstrument(
          { id: `synth-${i}` },
          { factory: createMockInstrument }
        )
        createSource({ id: `osc-${i}` }, { factory: createMockSource })
      })
      unmount()
    }

    expect(InstrumentRegistry.getIds()).toHaveLength(0)
    expect(SourceRegistry.getIds()).toHaveLength(0)
  })

  test('unmounts a node that is already disposed', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const gone = createMockInstrument()
    const fail = () => {
      throw new Error('Already disposed')
    }
    Object.assign(gone, { connect: fail, disconnect: fail, dispose: fail })
    const unmount = mount(() => {
      createInstrument({ id: 'synth' }, { factory: () => gone })
    })

    expect(unmount).not.toThrow()
    expect(warn).toHaveBeenCalledOnce()
    expect(InstrumentRegistry.getIds()).toHaveLength(0)
  })

  test('unmounts a source that cannot be stopped', () => {
    const error = vi.spyOn(console, 'error')
    const stopped = createMockSource()
    stopped.stop = () => {
      throw new Error('Already stopped')
    }
    const unmount = mount(() => {
      createSource({ id: 'osc' }, { factory: () => stopped })
    })

    expect(unmount).not.toThrow()
    expect(error).not.toHaveBeenCalled()
    expect(SourceRegistry.getIds()).toHaveLength(0)
  })
})
