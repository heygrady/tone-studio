import type { TimeSignature } from '@heygrady/tone-math'
import * as Tone from 'tone'
import { _cascade } from '../profiling/cascadeProfiler.js'
import { parseBarFromPosition, parseBeatFromPosition } from './position.js'

export type TransportState = 'started' | 'stopped' | 'paused'
export type TransportTimingAuthority = 'bootstrap' | 'arrangement'

export interface TransportServiceOptions {
  onStateChange?: (state: TransportState) => void
  onBarChange?: (bar: number) => void
  onBeatChange?: (beat: number) => void
  onBpmChange?: (bpm: number) => void
  onTimeSignatureChange?: (ts: TimeSignature) => void
  /** After the clock has reported a start, a stop, a new bar or a new beat */
  onTick?: () => void
  /**
   * Use Tone.Draw to defer signal updates from Transport callbacks to
   * requestAnimationFrame. Defaults to false.
   *
   * Tone.js Transport callbacks already run on the main JavaScript thread
   * (via setTimeout/setInterval), so Draw deferral just adds rAF latency
   * (0–16ms+) without keeping anything off the audio thread. Worse, it
   * causes bar/beat signals to arrive late, producing incorrect position
   * reads and backwards jumps.
   *
   * Leave disabled unless you have a specific reason to defer (e.g.,
   * synchronizing signal updates with visual frame boundaries).
   */
  useDraw?: boolean
}

/**
 * Domain service for managing Tone.Transport logic.
 * Decouples DAW-specific transport math and scheduling from SolidJS reactivity.
 */
export class TransportService {
  private transport: ReturnType<typeof Tone.getTransport>
  private scheduledEventIds = new Set<number>()
  private arrangementAuthorityHolders = 0
  private requestedTimeSignature: TimeSignature
  private scheduledTimeSignature: TimeSignature | null = null
  private seeking = false
  private readonly instanceId = Math.random().toString(36).slice(2, 6)

  constructor(
    transport: ReturnType<typeof Tone.getTransport>,
    private options: TransportServiceOptions = {}
  ) {
    this.transport = transport
    this.requestedTimeSignature = this.readTransportTimeSignature()
    this.setupEventListeners()
    console.log(`[TransportService] created instance=${this.instanceId}`)
  }

  private readTransportTimeSignature(): TimeSignature {
    const signature = this.transport.timeSignature
    if (Array.isArray(signature)) {
      return {
        numerator: signature[0] ?? 4,
        denominator: signature[1] ?? 4,
      }
    }

    return {
      numerator: signature ?? 4,
      denominator: 4,
    }
  }

  private isSameTimeSignature(a: TimeSignature, b: TimeSignature): boolean {
    return a.numerator === b.numerator && a.denominator === b.denominator
  }

  private canWriteTiming(authority: TransportTimingAuthority): boolean {
    return authority === 'arrangement' || this.arrangementAuthorityHolders === 0
  }

  private setupEventListeners(): void {
    if (this.transport && typeof this.transport.on === 'function') {
      this.transport.on('start', this.handleStart)
      this.transport.on('stop', this.handleStop)
      this.transport.on('pause', this.handlePause)
    }
  }

  public dispose(): void {
    console.log(`[TransportService] disposing instance=${this.instanceId}`)
    if (this.transport && typeof this.transport.off === 'function') {
      this.transport.off('start', this.handleStart)
      this.transport.off('stop', this.handleStop)
      this.transport.off('pause', this.handlePause)
    }
    this.clearBarBeatTracking()
  }

  /** Not while `setPosition` runs, because that is a call from outside. */
  private tick(): void {
    if (!this.seeking) this.options.onTick?.()
  }

  private runTask(task: () => void, time?: number): void {
    const useDraw = this.options.useDraw ?? false
    if (useDraw && time !== undefined) {
      Tone.Draw.schedule(task, time)
    } else {
      task()
    }
  }

  private handleStart = (time: number): void => {
    this.runTask(() => {
      this.options.onStateChange?.('started')
      this.tick()
    }, time)
  }

  private handleStop = (time: number): void => {
    this.runTask(() => {
      console.log(
        `[transport] stop → resetting bar to 0 svc=${this.instanceId}`
      )
      this.options.onStateChange?.('stopped')
      this.options.onBarChange?.(0)
      this.options.onBeatChange?.(0)
      this.tick()
    }, time)
  }

  private handlePause = (time: number): void => {
    this.runTask(() => {
      this.options.onStateChange?.('paused')
      this.tick()
    }, time)
  }

  /**
   * Map time signature denominator to Tone.js note value.
   */
  private getBeatUnit(ts: TimeSignature): string {
    const beatUnitMap: Record<number, string> = {
      2: '2n',
      4: '4n',
      8: '8n',
      16: '16n',
    }
    return beatUnitMap[ts.denominator] ?? '4n'
  }

  public clearBarBeatTracking(): void {
    for (const id of this.scheduledEventIds) {
      this.transport.clear(id)
    }
    this.scheduledEventIds.clear()
  }

  public scheduleBarBeatTracking(ts: TimeSignature): void {
    if (
      this.scheduledTimeSignature !== null &&
      this.isSameTimeSignature(this.scheduledTimeSignature, ts) &&
      this.scheduledEventIds.size > 0
    ) {
      return
    }

    this.scheduledTimeSignature = ts
    this.clearBarBeatTracking()

    // Sync Tone.Transport's time signature
    this.transport.timeSignature = [ts.numerator, ts.denominator]

    // Schedule bar updates
    let previousBarValue = -1
    const barEventId = this.transport.scheduleRepeat(
      (time) => {
        this.runTask(() => {
          const bar = parseBarFromPosition(this.transport.position as string)
          // Reset unified cascade profiler before cascade
          _cascade.reset()
          this.options.onBarChange?.(bar)
          this.tick()
          // Detect bar regression (backwards jump)
          if (previousBarValue >= 0 && bar < previousBarValue) {
            console.warn(
              `[transport] BAR REGRESSION: ${previousBarValue} → ${bar} (state=${this.transport.state})`
            )
          }
          const beforeGen =
            _cascade.firstGenAt > 0
              ? _cascade.firstGenAt - _cascade.cascadeStart
              : 0
          const afterGen =
            _cascade.lastGenAt > 0 ? performance.now() - _cascade.lastGenAt : 0
          const genPhase =
            _cascade.firstGenAt > 0 && _cascade.lastGenAt > 0
              ? _cascade.lastGenAt - _cascade.firstGenAt
              : 0
          const wall = performance.now() - _cascade.cascadeStart
          console.log(
            `[transport] bar=${bar} wall=${wall.toFixed(0)}ms | beforeGen=${beforeGen.toFixed(0)}ms genPhase=${genPhase.toFixed(0)}ms afterGen=${afterGen.toFixed(0)}ms`
          )
          console.log(`  ${_cascade.summary()}`)
          previousBarValue = bar
        }, time)
      },
      '1m',
      '0:0:0'
    )
    this.scheduledEventIds.add(barEventId)

    // Schedule beat updates
    let beatCallCount = 0
    const beatUnit = this.getBeatUnit(ts)
    const beatEventId = this.transport.scheduleRepeat(
      (time) => {
        beatCallCount++
        const callId = beatCallCount
        this.runTask(() => {
          const beat = parseBeatFromPosition(this.transport.position as string)
          const t0 = performance.now()
          this.options.onBeatChange?.(beat)
          this.tick()
          const dt = performance.now() - t0
          if (dt > 5) {
            console.log(
              `[transport] beat=${beat} call=#${callId} svc=${this.instanceId} cascade=${dt.toFixed(1)}ms`
            )
          }
        }, time)
      },
      beatUnit,
      '0:0:0'
    )
    this.scheduledEventIds.add(beatEventId)
  }

  public setBpm(
    bpm: number,
    authority: TransportTimingAuthority = 'bootstrap'
  ): void {
    if (!this.canWriteTiming(authority) || this.transport.bpm.value === bpm) {
      return
    }

    this.transport.bpm.value = bpm
    this.options.onBpmChange?.(bpm)
  }

  public setTimeSignature(
    ts: TimeSignature,
    authority: TransportTimingAuthority = 'bootstrap'
  ): void {
    if (
      !this.canWriteTiming(authority) ||
      this.isSameTimeSignature(this.requestedTimeSignature, ts)
    ) {
      return
    }

    this.requestedTimeSignature = ts
    this.options.onTimeSignatureChange?.(ts)
  }

  public setArrangementAuthorityActive(active: boolean): void {
    if (active) {
      this.arrangementAuthorityHolders += 1
      return
    }
    this.arrangementAuthorityHolders = Math.max(
      0,
      this.arrangementAuthorityHolders - 1
    )
  }

  public setUseDraw(useDraw: boolean): void {
    this.options.useDraw = useDraw
  }

  public start(time?: number): void {
    this.transport.start(time)
  }

  public stop(time?: number): void {
    this.transport.stop(time)
  }

  public pause(time?: number): void {
    this.transport.pause(time)
  }

  public getPosition(): string {
    return this.transport.position as string
  }

  public setPosition(position: string | number): void {
    // While it plays, the transport reports a stop and a start here.
    this.seeking = true
    this.transport.position = position
    this.seeking = false
    const posStr =
      typeof position === 'string'
        ? position
        : (this.transport.position as string)
    const bar = parseBarFromPosition(posStr)
    const beat = parseBeatFromPosition(posStr)
    this.options.onBarChange?.(bar)
    this.options.onBeatChange?.(beat)
  }
}
