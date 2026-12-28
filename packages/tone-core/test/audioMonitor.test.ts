import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import {
  type AudioHealthEvent,
  audioProbe,
  createAudioMonitor,
  resetNodeCounters,
  trackNodeCreated,
} from '../src/nodes/index.js'

function makeFakeContext(initialState: AudioContextState = 'running') {
  let state: AudioContextState = initialState
  let currentTime = 1
  let autoAdvance = true
  const listeners = new Set<() => void>()
  let samples: Float32Array = new Float32Array(256).fill(0.25)
  const resume = vi.fn(async () => {
    state = 'running'
    for (const cb of listeners) cb()
  })
  const suspend = vi.fn(async () => {
    state = 'suspended'
  })

  const analyser = {
    fftSize: 256,
    getFloatTimeDomainData(target: Float32Array) {
      target.set(samples.subarray(0, target.length))
    },
    disconnect: vi.fn(),
  }

  const destination = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    mute: false,
    volume: { value: -2 },
  }

  const context = {
    get state() {
      return state
    },
    get currentTime() {
      if (autoAdvance && state === 'running') {
        currentTime += 0.5
      }
      return currentTime
    },
    createAnalyser: vi.fn(() => analyser),
    addEventListener: vi.fn((event: string, cb: () => void) => {
      if (event === 'statechange') listeners.add(cb)
    }),
    removeEventListener: vi.fn((event: string, cb: () => void) => {
      if (event === 'statechange') listeners.delete(cb)
    }),
    resume,
    suspend,
  } as unknown as AudioContext

  return {
    context,
    destination,
    analyser,
    resume,
    suspend,
    setSamples(next: Float32Array) {
      samples = next
    },
    setState(next: AudioContextState) {
      state = next
      for (const cb of listeners) cb()
    },
    setFrozen(frozen: boolean) {
      autoAdvance = !frozen
    },
  }
}

describe('createAudioMonitor', () => {
  afterEach(() => {
    resetNodeCounters()
  })

  it('detects NaN poison on master output and recovers when finite signal returns', () => {
    const fake = makeFakeContext('running')
    const events: AudioHealthEvent[] = []
    const monitor = createAudioMonitor({
      context: fake.context,
      destination: fake.destination,
      pollMs: 500,
      expectingAudio: true,
      attachGlobal: false,
    })
    monitor.onEvent((e) => events.push(e))

    expect(monitor.poll().state).toBe('ok')

    const poisoned = new Float32Array(256)
    poisoned[12] = Number.NaN
    fake.setSamples(poisoned)

    const snap = monitor.poll()
    expect(snap.state).toBe('dropout')
    expect(snap.hasNan).toBe(true)
    expect(events.at(-1)?.kind).toBe('nan-poison')

    fake.setSamples(new Float32Array(256).fill(0.2))
    const recovered = monitor.poll()
    expect(recovered.state).toBe('ok')
    expect(recovered.hasNan).toBe(false)
    expect(events.at(-1)?.kind).toBe('recovered')

    monitor.dispose()
    expect(fake.analyser.disconnect).toHaveBeenCalled()
  })

  it('detects silent-dropout after 3000ms of silence while expecting audio', () => {
    const fake = makeFakeContext('running')
    const events: AudioHealthEvent[] = []
    const monitor = createAudioMonitor({
      context: fake.context,
      destination: fake.destination,
      pollMs: 500,
      silentDropoutMs: 3000,
      expectingAudio: true,
      attachGlobal: false,
    })
    monitor.onEvent((e) => events.push(e))

    fake.setSamples(new Float32Array(256))
    for (let i = 0; i < 5; i++) {
      expect(monitor.poll().state).toBe('ok')
    }
    expect(events).toHaveLength(0)

    const dropoutSnap = monitor.poll()
    expect(dropoutSnap.state).toBe('dropout')
    expect(dropoutSnap.silentMs).toBe(3000)
    expect(events).toHaveLength(1)
    expect(events[0]?.kind).toBe('silent-dropout')

    // Pausing clears silentMs.
    monitor.setExpectingAudio(false)
    expect(monitor.snapshot().silentMs).toBe(0)
    monitor.dispose()
  })

  it('detects context suspension and attempts autoResume when configured', () => {
    const fake = makeFakeContext('running')
    const events: AudioHealthEvent[] = []
    const monitor = createAudioMonitor({
      context: fake.context,
      destination: fake.destination,
      autoResume: true,
      expectingAudio: true,
      attachGlobal: false,
    })
    monitor.onEvent((e) => events.push(e))
    monitor.start()

    fake.setState('suspended')
    expect(events.some((e) => e.kind === 'context-suspended')).toBe(true)
    expect(fake.resume).toHaveBeenCalledTimes(1)

    monitor.dispose()
  })

  it('emits node-budget-high when activeNodes exceeds maxActiveNodes and supports reportError', () => {
    const fake = makeFakeContext('running')
    const events: AudioHealthEvent[] = []
    const monitor = createAudioMonitor({
      context: fake.context,
      destination: fake.destination,
      maxActiveNodes: 5,
      attachGlobal: false,
    })
    monitor.onEvent((e) => events.push(e))

    for (let i = 0; i < 6; i++) trackNodeCreated()
    expect(audioProbe.activeNodes).toBe(6)

    const snap = monitor.poll()
    expect(snap.state).toBe('warn')
    expect(events.at(-1)?.kind).toBe('node-budget-high')

    monitor.reportError('Soundtrack', new Error('boom'))
    expect(events.at(-1)?.kind).toBe('audio-error')
    expect(events.at(-1)?.source).toBe('Soundtrack')
    expect(events.at(-1)?.error).toBe('boom')

    monitor.dispose()
  })

  it('detects clock-frozen after 2 stalled polls, kicks CoreAudio, and exposes destination fields', async () => {
    const fake = makeFakeContext('running')
    fake.destination.mute = true
    fake.destination.volume.value = -6
    const events: AudioHealthEvent[] = []
    const monitor = createAudioMonitor({
      context: fake.context,
      destination: fake.destination,
      pollMs: 500,
      autoResume: true,
      expectingAudio: true,
      attachGlobal: false,
    })
    monitor.onEvent((e) => events.push(e))

    const first = monitor.poll()
    expect(first.contextTimeAdvancing).toBe(true)
    expect(first.destinationMuted).toBe(true)
    expect(first.destinationVolumeDb).toBe(-6)

    fake.setFrozen(true)
    expect(monitor.poll().state).toBe('ok') // 1 stalled poll
    const stalled = monitor.poll() // 2 consecutive stalled polls -> clock-frozen
    expect(stalled.state).toBe('dropout')
    expect(stalled.contextTimeAdvancing).toBe(false)
    expect(events.at(-1)?.kind).toBe('clock-frozen')
    expect(events.at(-1)?.destinationMuted).toBe(true)
    expect(events.at(-1)?.destinationVolumeDb).toBe(-6)

    await Promise.resolve()
    expect(fake.suspend).toHaveBeenCalledTimes(1)
    expect(fake.resume).toHaveBeenCalledTimes(1)

    monitor.dispose()
  })
})
