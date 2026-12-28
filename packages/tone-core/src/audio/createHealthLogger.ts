import type { AudioHealthEvent } from './createAudioMonitor.js'

const CRITICAL_KINDS = new Set<AudioHealthEvent['kind']>([
  'nan-poison',
  'silent-dropout',
  'clock-frozen',
  'audio-error',
])

export interface HealthLoggerOptions {
  /** Maximum number of recent events retained in memory. Default `50`. */
  readonly maxEvents?: number | undefined
  /** Prefix passed to `console.error` / `console.warn`. Default `'[audio-monitor]'`. */
  readonly prefix?: string | undefined
  /** Optional `window` property name to mirror recent events for live debugging. */
  readonly globalKey?: string | undefined
  /** Optional callback invoked for every logged event (e.g. telemetry POST). */
  readonly onEvent?: ((event: AudioHealthEvent) => void) | undefined
  /** Set `false` to silence console logging (useful in tests). Default `true`. */
  readonly logToConsole?: boolean | undefined
}

export interface HealthLogger {
  readonly handleEvent: (event: AudioHealthEvent) => void
  readonly events: () => readonly AudioHealthEvent[]
  readonly clear: () => void
}

/**
 * Pure zero-Tone audio health logger with severity classification, bounded ring
 * buffer, optional `window[globalKey]` mirroring, and telemetry callback hook.
 */
export function createHealthLogger(
  options: HealthLoggerOptions = {}
): HealthLogger {
  const maxEvents = Math.max(1, Math.round(options.maxEvents ?? 50))
  const prefix = options.prefix ?? '[audio-monitor]'
  const logToConsole = options.logToConsole ?? true
  const buffer: AudioHealthEvent[] = []

  const syncGlobal = () => {
    const key = options.globalKey
    if (key === undefined || typeof window === 'undefined') return
    ;(window as unknown as Record<string, unknown>)[key] = [...buffer]
  }

  return {
    handleEvent(event) {
      buffer.unshift(event)
      if (buffer.length > maxEvents) buffer.length = maxEvents
      syncGlobal()
      if (logToConsole) {
        if (CRITICAL_KINDS.has(event.kind)) {
          console.error(prefix, event.kind, event)
        } else if (event.kind !== 'recovered') {
          console.warn(prefix, event.kind, event)
        }
      }
      options.onEvent?.(event)
    },
    events() {
      return [...buffer]
    },
    clear() {
      buffer.length = 0
      syncGlobal()
    },
  }
}
