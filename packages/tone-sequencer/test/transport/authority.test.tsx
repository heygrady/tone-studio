import { createEffect, createSignal, flush } from 'solid-js'
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { mount } from '../../../../test/mount.ts'
import { Transport } from '../../src/transport/Transport.js'
import {
  TransportProvider,
  useTransport,
} from '../../src/transport/TransportContext.js'

const { mockTransport, resetTransportState, getBpmWriteCount } = vi.hoisted(
  () => {
    let bpmValue = 120
    let bpmWriteCount = 0
    let timeSignatureValue: [number, number] = [4, 4]

    const transport = {
      bpm: {
        get value() {
          return bpmValue
        },
        set value(next: number) {
          bpmValue = next
          bpmWriteCount += 1
        },
      },
      state: 'stopped' as string,
      get timeSignature() {
        return timeSignatureValue
      },
      set timeSignature(next: [number, number]) {
        timeSignatureValue = next
      },
      on: vi.fn(),
      off: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      pause: vi.fn(),
      scheduleRepeat: vi.fn(() => 0),
      clear: vi.fn(),
      position: '0:0:0',
      swing: 0,
      swingSubdivision: '8n',
    }

    return {
      mockTransport: transport,
      resetTransportState: () => {
        bpmValue = 120
        bpmWriteCount = 0
        transport.state = 'stopped'
        timeSignatureValue = [4, 4]
        transport.position = '0:0:0'
        transport.swing = 0
        transport.swingSubdivision = '8n'
      },
      getBpmWriteCount: () => bpmWriteCount,
    }
  }
)

vi.mock('tone', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    getTransport: vi.fn(() => mockTransport),
    getContext: vi.fn(() => ({
      state: 'suspended',
      rawContext: {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    })),
    getDestination: vi.fn(() => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      dispose: vi.fn(),
    })),
    Draw: {
      schedule: vi.fn((cb: () => void) => cb()),
    },
    dbToGain: vi.fn((db) => 10 ** (db / 20)),
    Gain: class {
      gain = {
        value: 1,
        rampTo: vi.fn(),
        cancelAndHoldAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        setValueAtTime: vi.fn(),
      }
      connect = vi.fn()
      disconnect = vi.fn()
      dispose = vi.fn()
    },
    Context: class {
      dispose() {}
    },
  }
})

function BootstrapTimeSignatureWriter(props: {
  numerator: number
  denominator: number
}) {
  const transport = useTransport()
  createEffect(
    () => ({ numerator: props.numerator, denominator: props.denominator }),
    (ts) => transport.setTimeSignature(ts, 'bootstrap')
  )
  return null
}

describe('Transport Authority Integration', () => {
  afterEach(() => {
    vi.clearAllMocks()
    resetTransportState()
  })

  test('standalone Transport bpm prop applies when arrangement authority is absent', () => {
    let getBpm: (() => number) | undefined
    const Capture = () => {
      getBpm = useTransport().bpm
      return null
    }
    const unmount = mount(() => (
      <TransportProvider>
        <Transport bpm={111}>
          <Capture />
        </Transport>
      </TransportProvider>
    ))

    expect(mockTransport.bpm.value).toBe(111)
    expect(getBpm?.()).toBe(111)
    unmount()
  })

  test('standalone bootstrap time signature applies when arrangement authority is absent', () => {
    const unmount = mount(() => (
      <TransportProvider>
        <BootstrapTimeSignatureWriter numerator={7} denominator={8} />
      </TransportProvider>
    ))

    expect(mockTransport.timeSignature).toEqual([7, 8])
    unmount()
  })

  test('Transport swing updates do not trigger additional bpm writes', () => {
    const [swing, setSwing] = createSignal(0)
    const unmount = mount(() => (
      <TransportProvider>
        <Transport bpm={117} swing={swing()} />
      </TransportProvider>
    ))
    expect(mockTransport.bpm.value).toBe(117)
    expect(getBpmWriteCount()).toBe(1)

    setSwing(0.35)
    flush()

    expect(mockTransport.swing).toBe(0.35)
    expect(mockTransport.bpm.value).toBe(117)
    expect(getBpmWriteCount()).toBe(1)
    unmount()
  })
})
