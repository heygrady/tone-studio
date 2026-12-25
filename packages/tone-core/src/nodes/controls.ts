import type { ToneAudioNode } from 'tone'
import type { Note } from './VoicePool.js'

/** Hits closer together than this, in seconds, count as one. */
const MIN_RETRIGGER_GAP = 0.001

/** Read and change the settings of a node by name. */
export interface ParamControl {
  /**
   * Set a parameter value for automation/macros.
   * @example setParam('detune', 100, Tone.now() + 0.1)
   */
  setParam: (param: string, value: number, time?: number) => void

  /**
   * Get current parameter value.
   * @example getParam('volume') // -6
   */
  getParam: (param: string) => number | undefined
}

/**
 * One way to play every instrument.
 *
 * Instruments with one voice ignore the note given to `triggerRelease`. Those
 * with many use it to release that voice. Callers need not know which it is.
 */
export interface InstrumentControl extends ParamControl {
  triggerAttack: (note: Note, time?: number, velocity?: number) => void

  /** Release a specific note. Monophonic instruments ignore the note. */
  triggerRelease: (note: Note, time?: number) => void

  triggerAttackRelease: (
    note: Note,
    duration: Note,
    time?: number,
    velocity?: number
  ) => void

  /** Release all currently sounding notes */
  releaseAll: (time?: number) => void

  /**
   * Change the note while a note is playing (portamento/glide).
   * @example setNote('D4', Tone.now() + 0.1)
   */
  setNote: (note: Note, time?: number) => void

  dispose: () => void
}

/** One way to run every source (Oscillator, Noise, Player, LFO). */
export interface SourceControl extends ParamControl {
  start: (time?: number) => void
  stop: (time?: number) => void
  dispose: () => void
}

/** A Tone.js instrument that plays one note at a time. */
export interface MonophonicInstrument extends ToneAudioNode {
  triggerAttackRelease: (
    note: Note,
    duration: Note,
    time?: number,
    velocity?: number
  ) => void
  triggerAttack: (note: Note, time?: number, velocity?: number) => void
  triggerRelease: (time?: number) => void
  setNote?: (note: Note, time?: number) => void
}

/** An instrument that plays many notes, and can release each one. */
export interface PolyphonicInstrument extends ToneAudioNode {
  triggerAttackRelease: (
    note: Note | Note[],
    duration: Note,
    time?: number,
    velocity?: number
  ) => void
  triggerAttack: (note: Note | Note[], time?: number, velocity?: number) => void
  triggerRelease: (note: Note | Note[], time?: number) => void
  releaseAll: (time?: number) => void
  setNote?: (note: Note, time?: number) => void
}

/** Anything that can be started and stopped. */
export interface SourceNode extends ToneAudioNode {
  start: (time?: number) => void
  stop: (time?: number) => void
}

export interface InstrumentControlOptions {
  /** Named in warnings, and read then. */
  readonly id: string
  /** Whether each note can be released on its own. */
  polyphonic?: boolean | undefined
  /** While this returns false, nothing plays. For samples that are loading. */
  canRespond?: (() => boolean) | undefined
}

/** Settings are signals or params, with a `value`, or plain numbers. */
function createParamControl(node: ToneAudioNode): ParamControl {
  const settings = node as unknown as Record<string, unknown>

  return {
    setParam: (param, value, time) => {
      const setting = settings[param]
      if (isSignal(setting)) {
        if (time !== undefined && setting.rampTo) setting.rampTo(value, time)
        else setting.value = value
      } else if (typeof setting === 'number') {
        settings[param] = value
      }
    },
    getParam: (param) => {
      const setting = settings[param]
      if (isSignal(setting)) return setting.value
      return typeof setting === 'number' ? setting : undefined
    },
  }
}

interface SignalLike {
  value: number
  rampTo?: (value: number, time: number) => void
}

function isSignal(setting: unknown): setting is SignalLike {
  return typeof setting === 'object' && setting !== null && 'value' in setting
}

function isPolyphonic(
  node: MonophonicInstrument | PolyphonicInstrument,
  polyphonic: boolean
): node is PolyphonicInstrument {
  return polyphonic && 'releaseAll' in node
}

/** Wrap a source so that it can be run and changed by name. */
export function createSourceControl(node: SourceNode): SourceControl {
  return {
    ...createParamControl(node),
    start: (time) => {
      node.start(time)
    },
    stop: (time) => {
      node.stop(time)
    },
    dispose: () => {
      node.dispose()
    },
  }
}

/** Wrap an instrument, so that one with a single voice plays like any other. */
export function createInstrumentControl(
  node: MonophonicInstrument | PolyphonicInstrument,
  options: InstrumentControlOptions
): InstrumentControl {
  const { polyphonic = false, canRespond = () => true } = options
  const params = createParamControl(node)

  /** Release one note, or all of them. */
  const release = (note: Note | undefined, time?: number) => {
    if (!canRespond()) return
    if (!isPolyphonic(node, polyphonic)) {
      ;(node as MonophonicInstrument).triggerRelease(time)
    } else if (note === undefined) node.releaseAll(time)
    else node.triggerRelease(note, time)
  }

  let lastHit = -1
  /** A single voice cannot start twice at one time. */
  const isRepeat = (note: Note, time: number | undefined): boolean => {
    if (polyphonic || time === undefined) return false
    const gap = time - lastHit
    if (gap < MIN_RETRIGGER_GAP) {
      console.warn(
        `Instrument "${options.id}" skipped a second hit at one time: note=${note} time=${time} gap=${gap}`
      )
      return true
    }
    lastHit = time
    return false
  }

  return {
    triggerAttack: (note, time, velocity) => {
      if (!canRespond() || isRepeat(note, time)) return
      node.triggerAttack(note, time, velocity)
    },
    triggerRelease: (note, time) => release(note, time),
    triggerAttackRelease: (note, duration, time, velocity) => {
      if (!canRespond() || isRepeat(note, time)) return
      node.triggerAttackRelease(note, duration, time, velocity)
    },
    releaseAll: (time) => release(undefined, time),
    setNote: (note, time) => {
      if (canRespond()) node.setNote?.(note, time)
    },
    setParam: (param, value, time) => {
      if (canRespond()) params.setParam(param, value, time)
    },
    getParam: params.getParam,
    dispose: () => {
      node.dispose()
    },
  }
}
