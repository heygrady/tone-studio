import * as Tone from 'tone'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import {
  TransportService,
  type TransportServiceOptions,
} from '../../src/transport/TransportService.js'

// Mock Tone
vi.mock('tone', () => {
  let listeners: Record<string, ((time: number) => void)[]> = {}

  const Transport = {
    bpm: { value: 120 },
    state: 'stopped',
    timeSignature: [4, 4],
    position: '0:0:0',
    on: vi.fn((event: string, cb: (time: number) => void) => {
      listeners[event] = listeners[event] || []
      listeners[event].push(cb)
    }),
    off: vi.fn((event: string, cb: (time: number) => void) => {
      if (listeners[event]) {
        listeners[event] = listeners[event].filter((l) => l !== cb)
      }
    }),
    start: vi.fn((time?: number) => {
      const t = time ?? 0
      listeners.start?.forEach((cb) => {
        cb(t)
      })
    }),
    stop: vi.fn((time?: number) => {
      const t = time ?? 0
      listeners.stop?.forEach((cb) => {
        cb(t)
      })
    }),
    pause: vi.fn((time?: number) => {
      const t = time ?? 0
      listeners.pause?.forEach((cb) => {
        cb(t)
      })
    }),
    clear: vi.fn(),
    scheduleRepeat: vi.fn(() => Math.random()),
  }

  return {
    getTransport: vi.fn(() => Transport),
    // tone-core extends it when it loads
    MembraneSynth: class {},
    Transport,
    Draw: {
      schedule: vi.fn((cb) => cb()),
    },
    now: vi.fn(() => 0),
    Frequency: (_f: unknown) => ({ toMidi: () => 60 }),
    resetTransport: () => {
      listeners = {}
    },
  }
})

describe('TransportService', () => {
  let transport: typeof Tone.Transport
  let service: TransportService
  let options: TransportServiceOptions

  beforeEach(() => {
    transport = Tone.getTransport()
    options = {
      onStateChange: vi.fn(),
      onBarChange: vi.fn(),
      onBeatChange: vi.fn(),
      onBpmChange: vi.fn(),
      onTimeSignatureChange: vi.fn(),
    }
    // Reset mocks and internal listener state
    vi.clearAllMocks()
    ;(Tone as unknown as { resetTransport: () => void }).resetTransport()

    transport.position = '0:0:0'
    transport.bpm.value = 120
    transport.timeSignature = [4, 4]

    service = new TransportService(transport, options)
  })

  it('should set BPM', () => {
    service.setBpm(140)
    expect(transport.bpm.value).toBe(140)
    expect(options.onBpmChange).toHaveBeenCalledWith(140)
  })

  it('should no-op unchanged BPM writes', () => {
    service.setBpm(120)
    expect(options.onBpmChange).not.toHaveBeenCalled()
  })

  it('should respect useDraw option', () => {
    // With useDraw: false (default) — callbacks fire directly
    service.start()
    expect(Tone.Draw.schedule).not.toHaveBeenCalled()
    expect(options.onStateChange).toHaveBeenCalledWith('started')

    // Clean up shared state and previous service
    service.dispose()
    vi.clearAllMocks()
    ;(Tone as unknown as { resetTransport: () => void }).resetTransport()

    // With useDraw: true — callbacks deferred via Draw
    const serviceWithDraw = new TransportService(transport, {
      ...options,
      useDraw: true,
    })
    serviceWithDraw.start()
    expect(Tone.Draw.schedule).toHaveBeenCalled()
  })

  it('should track and clear all scheduled events', () => {
    const ts = { numerator: 4, denominator: 4 }
    service.scheduleBarBeatTracking(ts)

    expect(transport.scheduleRepeat).toHaveBeenCalledTimes(2)

    service.clearBarBeatTracking()
    expect(transport.clear).toHaveBeenCalledTimes(2)
  })

  it('should start, stop, and pause transport', () => {
    service.start()
    expect(transport.start).toHaveBeenCalled()

    service.pause()
    expect(transport.pause).toHaveBeenCalled()

    service.stop()
    expect(transport.stop).toHaveBeenCalled()
  })

  it('should handle time signature changes and schedule tracking', () => {
    const ts = { numerator: 3, denominator: 4 }

    service.scheduleBarBeatTracking(ts)

    expect(transport.timeSignature).toEqual([3, 4])
    expect(transport.scheduleRepeat).toHaveBeenCalledTimes(2)
    expect(options.onTimeSignatureChange).not.toHaveBeenCalled()
  })

  it('should set time signature and fire onTimeSignatureChange', () => {
    const ts = { numerator: 6, denominator: 8 }
    service.setTimeSignature(ts)
    expect(options.onTimeSignatureChange).toHaveBeenCalledWith(ts)
  })

  it('should no-op unchanged time signature writes', () => {
    service.setTimeSignature({ numerator: 4, denominator: 4 })
    expect(options.onTimeSignatureChange).not.toHaveBeenCalled()
  })

  it('should no-op repeat scheduling when time signature is unchanged', () => {
    const ts = { numerator: 4, denominator: 4 }
    service.scheduleBarBeatTracking(ts)
    service.scheduleBarBeatTracking(ts)
    expect(transport.scheduleRepeat).toHaveBeenCalledTimes(2)
  })

  it('should block bootstrap timing writes while arrangement authority is active', () => {
    service.setArrangementAuthorityActive(true)
    service.setBpm(90, 'bootstrap')
    service.setTimeSignature({ numerator: 3, denominator: 4 }, 'bootstrap')

    expect(transport.bpm.value).toBe(120)
    expect(options.onBpmChange).not.toHaveBeenCalled()
    expect(options.onTimeSignatureChange).not.toHaveBeenCalled()
  })

  it('should allow arrangement timing writes while arrangement authority is active', () => {
    const ts = { numerator: 3, denominator: 4 }
    service.setArrangementAuthorityActive(true)
    service.setBpm(90, 'arrangement')
    service.setTimeSignature(ts, 'arrangement')

    expect(transport.bpm.value).toBe(90)
    expect(options.onBpmChange).toHaveBeenCalledWith(90)
    expect(options.onTimeSignatureChange).toHaveBeenCalledWith(ts)
  })

  it('should apply scheduled tracking after time signature write for the same value', () => {
    const ts = { numerator: 3, denominator: 4 }

    service.setArrangementAuthorityActive(true)
    service.setTimeSignature(ts, 'arrangement')
    service.scheduleBarBeatTracking(ts)

    expect(options.onTimeSignatureChange).toHaveBeenCalledWith(ts)
    expect(transport.timeSignature).toEqual([3, 4])
    expect(transport.scheduleRepeat).toHaveBeenCalledTimes(2)
  })

  it('should keep bootstrap writers blocked until all arrangement authorities release', () => {
    service.setArrangementAuthorityActive(true)
    service.setArrangementAuthorityActive(true)
    service.setArrangementAuthorityActive(false)

    service.setBpm(90, 'bootstrap')
    expect(transport.bpm.value).toBe(120)
    expect(options.onBpmChange).not.toHaveBeenCalled()

    service.setArrangementAuthorityActive(false)
    service.setBpm(90, 'bootstrap')
    expect(transport.bpm.value).toBe(90)
    expect(options.onBpmChange).toHaveBeenCalledWith(90)
  })

  it('should get and set position', () => {
    transport.position = '2:0:0'
    expect(service.getPosition()).toBe('2:0:0')

    service.setPosition('4:0:0')
    expect(transport.position).toBe('4:0:0')
    expect(options.onBarChange).toHaveBeenCalledWith(4)
    expect(options.onBeatChange).toHaveBeenCalledWith(0)
  })
})
