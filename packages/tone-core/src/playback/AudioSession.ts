import { setAudible } from './soundBoard.js'

/** Events that browsers accept as permission to start audio. */
const GESTURES = ['keydown', 'pointerdown', 'pointerup'] as const

export interface AudioSessionOptions {
  /** Loads the sounds, and in time leads to a call of `attach`. */
  load: () => Promise<void>
  /** Called once, when audio cannot be used on this page. */
  onError: (error: unknown) => void
}

/**
 * Loads audio on the first key press, click or touch, starts it, and knows when
 * it can be heard. Must not import Tone.js, which is what it loads.
 */
export class AudioSession {
  private start: (() => Promise<void>) | undefined
  private loading = false
  private touched = false
  private running = false
  private muted = false
  private failed = false

  constructor(private readonly options: AudioSessionOptions) {
    // Capture, so that a page that stops the event still starts audio.
    for (const gesture of GESTURES) {
      window.addEventListener(gesture, this.onGesture, true)
    }
    document.addEventListener('visibilitychange', this.update)
  }

  /** While muted, nothing is loaded and nothing plays. */
  setMuted(muted: boolean): void {
    this.muted = muted
    this.update()
    if (this.touched) this.wake()
  }

  /** Give the function that starts audio, once the sounds are ready. */
  attach(start: () => Promise<void>): void {
    this.start = start
    this.wake()
  }

  /** Tell whether the browser is running audio right now. */
  setRunning(running: boolean): void {
    this.running = running
    this.update()
  }

  readonly fail = (error: unknown): void => {
    if (this.failed) return
    this.failed = true
    this.update()
    this.options.onError(error)
  }

  dispose(): void {
    for (const gesture of GESTURES) {
      window.removeEventListener(gesture, this.onGesture, true)
    }
    document.removeEventListener('visibilitychange', this.update)
    setAudible(false)
  }

  private readonly onGesture = (): void => {
    this.touched = true
    this.wake()
  }

  private readonly update = (): void => {
    const { running, muted, failed } = this
    setAudible(running && !muted && !failed && !document.hidden)
  }

  /**
   * The browser may refuse to start, or suspend audio later, for example during
   * a phone call. So every gesture tries again until audio runs.
   */
  private wake(): void {
    if (this.running || this.muted || this.failed) return
    if (this.start !== undefined) {
      this.start().catch(() => {})
    } else if (!this.loading) {
      this.loading = true
      this.options.load().catch(this.fail)
    }
  }
}
