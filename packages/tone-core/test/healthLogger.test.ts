import { describe, expect, it, vi } from 'vite-plus/test'
import type { AudioHealthEvent } from '../src/audio/createAudioMonitor.js'
import { createHealthLogger } from '../src/audio/createHealthLogger.js'

const makeEvent = (
  kind: AudioHealthEvent['kind'],
  at = 100
): AudioHealthEvent => ({
  kind,
  at: new Date(at).toISOString(),
  message: kind,
  state: kind === 'recovered' ? 'ok' : 'dropout',
  peakDb: -Infinity,
  activeNodes: 10,
  contextState: 'running',
  contextTime: 1,
  contextTimeAdvancing: kind !== 'clock-frozen',
  destinationMuted: false,
  destinationVolumeDb: 0,
})

describe('createHealthLogger', () => {
  it('classifies severity, caps ring buffer, and invokes onEvent', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const seen: AudioHealthEvent['kind'][] = []

    const logger = createHealthLogger({
      maxEvents: 3,
      prefix: '[test-health]',
      onEvent: (event) => seen.push(event.kind),
    })

    logger.handleEvent(makeEvent('nan-poison', 1))
    logger.handleEvent(makeEvent('context-suspended', 2))
    logger.handleEvent(makeEvent('recovered', 3))
    logger.handleEvent(makeEvent('clock-frozen', 4))

    expect(logger.events().map((e) => e.kind)).toEqual([
      'clock-frozen',
      'recovered',
      'context-suspended',
    ])
    expect(seen).toEqual([
      'nan-poison',
      'context-suspended',
      'recovered',
      'clock-frozen',
    ])
    expect(errSpy).toHaveBeenCalledTimes(2)
    expect(warnSpy).toHaveBeenCalledTimes(1)

    logger.clear()
    expect(logger.events()).toEqual([])

    errSpy.mockRestore()
    warnSpy.mockRestore()
  })
})
