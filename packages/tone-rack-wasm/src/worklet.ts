/**
 * Zero-dependency Rust/WASM polyphonic synthesizer cores for Node, browsers,
 * and `AudioWorkletGlobalScope`. Contains NO `tone` import so it loads safely
 * inside `audioWorklet.addModule()`.
 *
 * @packageDocumentation
 */

export const WASM_SYNTH_CORES = [
  'va-supersaw',
  'fm-dx',
  'wavetable',
  'mono-bass',
  'mono-lead',
  'plucked-string',
  'drawbar-organ',
] as const
export type WasmSynthCoreName = (typeof WASM_SYNTH_CORES)[number]

export const WASM_SYNTH_CORE_ID: Readonly<Record<WasmSynthCoreName, number>> = {
  'va-supersaw': 0,
  'fm-dx': 1,
  wavetable: 2,
  'mono-bass': 3,
  'mono-lead': 4,
  'plucked-string': 5,
  'drawbar-organ': 6,
}

export const WASM_SYNTH_PARAMS = [
  'tone',
  'decay',
  'color',
  'space',
  'resonance',
  'attack',
  'sustain',
  'filterEnv',
  'glide',
  'vibrato',
  'vibratoDelay',
  'velocityFilter',
  'pitchEnv',
  'drift',
] as const
export type WasmSynthParam = (typeof WASM_SYNTH_PARAMS)[number]

/** Extended parity parameters supported by `tone_synth.wasm` (`highpass`, `sub`). */
export const WASM_SYNTH_EXTRA_PARAMS = ['highpass', 'sub'] as const
export type WasmSynthExtraParam = (typeof WASM_SYNTH_EXTRA_PARAMS)[number]

/** Union of all base and extended Rust/WASM synth parameters. */
export type WasmSynthAnyParam = WasmSynthParam | WasmSynthExtraParam

export const WASM_SYNTH_PARAM_ID: Readonly<Record<WasmSynthAnyParam, number>> =
  {
    tone: 0,
    decay: 1,
    color: 2,
    space: 3,
    resonance: 4,
    attack: 5,
    sustain: 6,
    filterEnv: 7,
    glide: 8,
    vibrato: 9,
    vibratoDelay: 10,
    velocityFilter: 11,
    pitchEnv: 12,
    drift: 13,
    highpass: 14,
    sub: 15,
  }

export interface WasmSynthExports {
  readonly memory: WebAssembly.Memory
  readonly left_buf_ptr: () => number
  readonly right_buf_ptr: () => number
  readonly max_block_frames: () => number
  readonly synth_init: (
    sampleRate: number,
    coreId: number,
    maxVoices: number
  ) => void
  readonly synth_note_on: (midiNote: number, velocity: number) => void
  readonly synth_note_off: (midiNote: number) => void
  readonly synth_all_notes_off: () => void
  readonly synth_set_param: (paramId: number, value: number) => void
  readonly synth_set_param_ramp?: (
    paramId: number,
    value: number,
    durationSec: number
  ) => void
  readonly synth_get_param?: (paramId: number) => number
  readonly synth_active_voices: () => number
  readonly synth_render: (frames: number) => number
}

export interface LoadWasmSynthOptions {
  /** Sample rate in Hz. Default `44100`. */
  readonly sampleRate?: number
  /** Active synth core. Default `'va-supersaw'`. */
  readonly core?: WasmSynthCoreName
  /** Maximum polyphony (`1..16`). Default `8`. */
  readonly maxVoices?: number
}

export interface WasmSynthCore {
  readonly core: WasmSynthCoreName
  readonly maxVoices: number
  readonly maxBlockFrames: number
  reconfigure: (
    core: WasmSynthCoreName,
    maxVoices?: number,
    sampleRate?: number
  ) => void
  noteOn: (midiNote: number, velocity?: number) => void
  noteOff: (midiNote: number) => void
  allNotesOff: () => void
  setParam: (param: WasmSynthAnyParam, value: number, over?: number) => void
  getParam: (param: WasmSynthAnyParam) => number
  activeVoices: () => number
  /**
   * Render up to `maxBlockFrames` (128) stereo frames into static WASM buffers.
   * Returned `Float32Array` views alias WASM linear memory for zero-allocation
   * audio-thread playback — copy them before the next `render()` call if retaining.
   */
  render: (frames?: number) => {
    readonly left: Float32Array
    readonly right: Float32Array
  }
}

function isExports(
  value: WebAssembly.Exports
): value is WebAssembly.Exports & WasmSynthExports {
  return (
    value.memory instanceof WebAssembly.Memory &&
    typeof value.left_buf_ptr === 'function' &&
    typeof value.right_buf_ptr === 'function' &&
    typeof value.max_block_frames === 'function' &&
    typeof value.synth_init === 'function' &&
    typeof value.synth_note_on === 'function' &&
    typeof value.synth_note_off === 'function' &&
    typeof value.synth_all_notes_off === 'function' &&
    typeof value.synth_set_param === 'function' &&
    typeof value.synth_active_voices === 'function' &&
    typeof value.synth_render === 'function'
  )
}

/**
 * Instantiate the compiled `tone_synth.wasm` binary and return a typed,
 * zero-allocation `WasmSynthCore`. Works in Node, browsers, and `AudioWorklet`.
 */
export async function loadWasmSynth(
  wasmBytes: BufferSource | WebAssembly.Module,
  options: LoadWasmSynthOptions = {}
): Promise<WasmSynthCore> {
  const result =
    wasmBytes instanceof WebAssembly.Module
      ? { instance: await WebAssembly.instantiate(wasmBytes) }
      : await WebAssembly.instantiate(wasmBytes)

  const raw = result.instance.exports
  if (!isExports(raw)) {
    throw new Error('Invalid tone_synth.wasm exports')
  }

  let activeCore: WasmSynthCoreName = options.core ?? 'va-supersaw'
  let activeSampleRate = options.sampleRate ?? 44_100
  let activeMaxVoices = Math.max(
    1,
    Math.min(16, Math.round(options.maxVoices ?? 8))
  )
  const maxBlockFrames = raw.max_block_frames()
  const leftPtr = raw.left_buf_ptr()
  const rightPtr = raw.right_buf_ptr()

  raw.synth_init(
    activeSampleRate,
    WASM_SYNTH_CORE_ID[activeCore],
    activeMaxVoices
  )

  return {
    get core() {
      return activeCore
    },
    get maxVoices() {
      return activeMaxVoices
    },
    maxBlockFrames,
    reconfigure(nextCore, nextMaxVoices, nextSampleRate) {
      activeCore = nextCore
      if (nextSampleRate !== undefined) activeSampleRate = nextSampleRate
      if (nextMaxVoices !== undefined) {
        activeMaxVoices = Math.max(1, Math.min(16, Math.round(nextMaxVoices)))
      }
      raw.synth_init(
        activeSampleRate,
        WASM_SYNTH_CORE_ID[activeCore],
        activeMaxVoices
      )
    },
    noteOn(midiNote, velocity = 0.85) {
      raw.synth_note_on(midiNote, velocity)
    },
    noteOff(midiNote) {
      raw.synth_note_off(midiNote)
    },
    allNotesOff() {
      raw.synth_all_notes_off()
    },
    setParam(param, value, over = 0) {
      const id = WASM_SYNTH_PARAM_ID[param]
      if (
        over > 0 &&
        Number.isFinite(over) &&
        typeof raw.synth_set_param_ramp === 'function'
      ) {
        raw.synth_set_param_ramp(id, value, over)
      } else {
        raw.synth_set_param(id, value)
      }
    },
    getParam(param) {
      if (typeof raw.synth_get_param === 'function') {
        return raw.synth_get_param(WASM_SYNTH_PARAM_ID[param])
      }
      return 0
    },
    activeVoices() {
      return raw.synth_active_voices()
    },
    render(frames = maxBlockFrames) {
      const rendered = raw.synth_render(frames)
      const left = new Float32Array(raw.memory.buffer, leftPtr, rendered)
      const right = new Float32Array(raw.memory.buffer, rightPtr, rendered)
      return { left, right }
    },
  }
}

/** Minimal `AudioWorkletProcessor` base interface for bundler-safe worklet registration. */
export interface WorkletProcessorLike {
  readonly port: {
    onmessage: ((event: { readonly data: unknown }) => void) | null
    postMessage: (message: unknown) => void
  }
}

export type WorkletMessage =
  | {
      readonly type: 'init'
      readonly wasmBytes: ArrayBuffer | WebAssembly.Module
      readonly core?: WasmSynthCoreName
      readonly maxVoices?: number
      readonly sampleRate?: number
      readonly startFrame?: number
    }
  | {
      readonly type: 'reconfigure'
      readonly core: WasmSynthCoreName
      readonly maxVoices?: number
      readonly sampleRate?: number
    }
  | {
      readonly type: 'noteOn'
      readonly midiNote: number
      readonly velocity?: number
      /** Target AudioContext time in seconds for sample-accurate dispatch. */
      readonly at?: number
      /** Target AudioContext sample frame for sample-accurate dispatch. */
      readonly atFrame?: number
    }
  | {
      readonly type: 'noteOff'
      readonly midiNote: number
      /** Target AudioContext time in seconds for sample-accurate dispatch. */
      readonly at?: number
      /** Target AudioContext sample frame for sample-accurate dispatch. */
      readonly atFrame?: number
    }
  | { readonly type: 'allNotesOff' }
  | { readonly type: 'dispose' }
  | {
      readonly type: 'setParam'
      readonly param: WasmSynthAnyParam
      readonly value: number
      /** Smooth linear ramp duration in seconds (default `0` = immediate). */
      readonly over?: number
      /** Target AudioContext time in seconds for sample-accurate dispatch. */
      readonly at?: number
      /** Target AudioContext sample frame for sample-accurate dispatch. */
      readonly atFrame?: number
    }

type ScheduledWorkletMessage = Extract<
  WorkletMessage,
  { readonly type: 'noteOn' | 'noteOff' | 'setParam' }
>

interface QueuedWorkletEvent {
  readonly frame: number
  readonly seq: number
  readonly msg: ScheduledWorkletMessage
}

/** Maximum messages queued while `loadWasmSynth()` is resolving. */
const MAX_PENDING_MESSAGES = 64
/** Maximum future timed events retained in the worklet's sorted queue. */
const MAX_SCHEDULED_EVENTS = 512

function readGlobalCurrentFrame(): number | undefined {
  const scope = globalThis as { currentFrame?: unknown }
  return typeof scope.currentFrame === 'number' &&
    Number.isFinite(scope.currentFrame)
    ? scope.currentFrame
    : undefined
}

/**
 * Factory for an app-supplied `AudioWorkletProcessor` subclass wrapping
 * `tone_synth.wasm`. Keeps zero magic worklet paths in the library: the app
 * writes its own 3-line `tone-synth.worklet.ts` and loads it via
 * `new URL('./tone-synth.worklet.ts', import.meta.url)`.
 */
export function createToneSynthWorkletClass(
  ProcessorBase: new () => WorkletProcessorLike,
  defaultSampleRate = 48_000
): new () => WorkletProcessorLike & {
  process: (inputs: Float32Array[][], outputs: Float32Array[][]) => boolean
} {
  return class ToneSynthWorkletProcessor extends ProcessorBase {
    private synth: WasmSynthCore | undefined
    private pending: WorkletMessage[] = []
    private eventQueue: QueuedWorkletEvent[] = []
    private eventSeq = 0
    private activeSampleRate = defaultSampleRate
    private frameCursor = 0
    private disposed = false

    private resolveTargetFrame(
      msg: ScheduledWorkletMessage
    ): number | undefined {
      if (msg.atFrame !== undefined && Number.isFinite(msg.atFrame)) {
        return Math.max(0, Math.round(msg.atFrame))
      }
      if (msg.at !== undefined && Number.isFinite(msg.at)) {
        return Math.max(0, Math.round(msg.at * this.activeSampleRate))
      }
      return undefined
    }

    private enqueueEvent(frame: number, msg: ScheduledWorkletMessage): void {
      if (this.eventQueue.length >= MAX_SCHEDULED_EVENTS) {
        this.eventQueue.shift()
      }
      const entry: QueuedWorkletEvent = {
        frame,
        seq: this.eventSeq++,
        msg,
      }
      // Keep eventQueue sorted by (frame, seq); fast-path append when in order.
      const len = this.eventQueue.length
      if (len === 0 || (this.eventQueue[len - 1]?.frame ?? -1) <= frame) {
        this.eventQueue.push(entry)
        return
      }
      let idx = len
      while (idx > 0 && (this.eventQueue[idx - 1]?.frame ?? -1) > frame) {
        idx -= 1
      }
      this.eventQueue.splice(idx, 0, entry)
    }

    private applyImmediate(msg: WorkletMessage): void {
      const synth = this.synth
      if (synth === undefined) return
      if (msg.type === 'reconfigure') {
        this.eventQueue.length = 0
        if (msg.sampleRate !== undefined && Number.isFinite(msg.sampleRate)) {
          this.activeSampleRate = msg.sampleRate
        }
        synth.allNotesOff()
        synth.reconfigure(msg.core, msg.maxVoices, msg.sampleRate)
      } else if (msg.type === 'noteOn') {
        synth.noteOn(msg.midiNote, msg.velocity)
      } else if (msg.type === 'noteOff') {
        synth.noteOff(msg.midiNote)
      } else if (msg.type === 'allNotesOff') {
        this.eventQueue.length = 0
        synth.allNotesOff()
      } else if (msg.type === 'setParam') {
        synth.setParam(msg.param, msg.value, msg.over)
      }
    }

    private dispatch(msg: WorkletMessage): void {
      if (
        msg.type === 'noteOn' ||
        msg.type === 'noteOff' ||
        msg.type === 'setParam'
      ) {
        const targetFrame = this.resolveTargetFrame(msg)
        if (targetFrame !== undefined) {
          this.enqueueEvent(targetFrame, msg)
          return
        }
      }
      this.applyImmediate(msg)
    }

    constructor() {
      super()
      this.port.onmessage = (event) => {
        if (this.disposed) return
        const msg = event.data as WorkletMessage | undefined
        if (msg === undefined || typeof msg !== 'object') return
        if (msg.type === 'dispose') {
          this.disposed = true
          this.eventQueue.length = 0
          this.synth?.allNotesOff()
          this.synth = undefined
          this.pending.length = 0
          this.port.onmessage = null
          return
        }
        if (msg.type === 'init') {
          if (msg.sampleRate !== undefined && Number.isFinite(msg.sampleRate)) {
            this.activeSampleRate = msg.sampleRate
          }
          if (msg.startFrame !== undefined && Number.isFinite(msg.startFrame)) {
            this.frameCursor = Math.max(0, Math.round(msg.startFrame))
          }
          void loadWasmSynth(msg.wasmBytes, {
            sampleRate: this.activeSampleRate,
            ...(msg.core !== undefined && { core: msg.core }),
            ...(msg.maxVoices !== undefined && { maxVoices: msg.maxVoices }),
          }).then((core) => {
            if (this.disposed) return
            this.synth = core
            const queued = this.pending
            this.pending = []
            for (const item of queued) {
              this.dispatch(item)
            }
            this.port.postMessage({ type: 'ready', core: core.core })
          })
          return
        }
        if (this.synth === undefined) {
          if (this.pending.length < MAX_PENDING_MESSAGES) {
            this.pending.push(msg)
          }
          return
        }
        this.dispatch(msg)
      }
    }

    process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
      if (this.disposed) return false
      const synth = this.synth
      const out = outputs[0]
      if (synth === undefined || out === undefined) return true
      const outL = out[0]
      const outR = out[1]
      const frames = outL?.length ?? 0
      if (frames === 0) return true

      const globalFrame = readGlobalCurrentFrame()
      const blockStart = globalFrame ?? this.frameCursor
      const blockEnd = blockStart + frames
      this.frameCursor = blockEnd

      const firstQueued = this.eventQueue[0]
      if (firstQueued === undefined || firstQueued.frame >= blockEnd) {
        const { left, right } = synth.render(frames)
        if (outL !== undefined) outL.set(left)
        if (outR !== undefined) outR.set(right)
        return true
      }

      // Sub-quantum sample-accurate rendering: split the render block at exact event offsets.
      let offset = 0
      let head = 0
      const queue = this.eventQueue
      while (offset < frames) {
        const curFrame = blockStart + offset
        while (
          head < queue.length &&
          (queue[head]?.frame ?? Number.POSITIVE_INFINITY) <= curFrame
        ) {
          const ev = queue[head]
          head += 1
          if (ev !== undefined) this.applyImmediate(ev.msg)
        }
        const upcoming = queue[head]
        const nextOffset =
          upcoming !== undefined && upcoming.frame < blockEnd
            ? Math.max(offset + 1, upcoming.frame - blockStart)
            : frames
        const sliceLen = Math.min(nextOffset - offset, synth.maxBlockFrames)
        const { left, right } = synth.render(sliceLen)
        if (outL !== undefined) outL.set(left, offset)
        if (outR !== undefined) outR.set(right, offset)
        offset += sliceLen
      }
      if (head > 0) {
        queue.splice(0, head)
      }
      return true
    }
  }
}
