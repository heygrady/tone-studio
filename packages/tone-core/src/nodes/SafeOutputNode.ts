import { Gain, Limiter, type WaveShaper } from 'tone'
import { ToneAudioNode } from 'tone/build/esm/core/context/ToneAudioNode.js'
import { createCeiling } from './createCeiling.js'
import { safeRamp } from './safeRamp.js'

/** Levels that cannot clip, and a mute that cannot click. */
export class SafeOutputNode extends ToneAudioNode {
  override readonly name = 'SafeOutputNode'
  override readonly input: Gain
  override readonly output: WaveShaper
  private readonly limiter: Limiter

  constructor() {
    super()
    const { context } = this
    this.input = new Gain({ context })
    this.limiter = new Limiter({ context, threshold: -6 })
    this.output = createCeiling()
    this.input.chain(this.limiter, this.output)
  }

  setMuted(muted: boolean): void {
    safeRamp(this.input.gain, muted ? 0 : 1, 0.1)
  }

  override dispose(): this {
    super.dispose()
    this.limiter.dispose()
    return this
  }
}
