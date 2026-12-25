import { audioProbe } from '@heygrady/tone-core/nodes'

/**
 * Unified cascade profiler for tracing per-bar reactive cascades.
 *
 * Each stage in the reactive cascade accumulates its wall-clock time here.
 * TransportService calls `reset()` before firing `onBarChange` and
 * `summary()` after to print a single-line breakdown.
 *
 * Stages (in cascade order):
 *   Sequencer effects → Generator effects → Clip dispatch effects →
 *   useTrack scheduling
 */
export const _cascade = {
  // ── Timestamps ──
  cascadeStart: 0,
  firstGenAt: 0,
  lastGenAt: 0,

  // ── Sequencer ──
  seekEffectTime: 0,
  seekEffectCount: 0,

  // ── Clip ──
  clipDispatchTime: 0,
  clipDispatchCount: 0,

  // ── Generator ──
  genTime: 0,
  genCount: 0,
  emitTime: 0,

  // ── Scheduling ──
  schedTime: 0,
  schedCount: 0,

  // ── Audio parameter updates (safeRamp, createAudioNode sync) ──
  safeRampTime: 0,
  safeRampCount: 0,
  audioSyncTime: 0,
  audioSyncCount: 0,

  reset() {
    this.cascadeStart = performance.now()
    this.firstGenAt = 0
    this.lastGenAt = 0

    this.seekEffectTime = 0
    this.seekEffectCount = 0

    this.clipDispatchTime = 0
    this.clipDispatchCount = 0

    this.genTime = 0
    this.genCount = 0
    this.emitTime = 0

    this.schedTime = 0
    this.schedCount = 0

    this.safeRampTime = 0
    this.safeRampCount = 0
    this.audioSyncTime = 0
    this.audioSyncCount = 0
  },

  summary(): string {
    const total =
      this.seekEffectTime +
      this.clipDispatchTime +
      this.genTime +
      this.emitTime +
      this.schedTime +
      this.safeRampTime +
      this.audioSyncTime

    const dt = performance.now() - this.cascadeStart
    const unaccounted = dt - total

    return [
      `seek=${this.seekEffectTime.toFixed(0)}ms(×${this.seekEffectCount})`,
      `clip=${this.clipDispatchTime.toFixed(0)}ms(×${this.clipDispatchCount})`,
      `gen=${this.genTime.toFixed(0)}ms(×${this.genCount})`,
      `emit=${this.emitTime.toFixed(0)}ms`,
      `sched=${this.schedTime.toFixed(0)}ms(×${this.schedCount})`,
      `ramp=${this.safeRampTime.toFixed(0)}ms(×${this.safeRampCount})`,
      `sync=${this.audioSyncTime.toFixed(0)}ms(×${this.audioSyncCount})`,
      `sum=${total.toFixed(0)}ms`,
      `wall=${dt.toFixed(0)}ms`,
      `gap=${unaccounted.toFixed(0)}ms`,
    ].join(' | ')
  },
}

audioProbe.onRamp = (ms) => {
  _cascade.safeRampTime += ms
  _cascade.safeRampCount++
}

audioProbe.onSync = (ms) => {
  _cascade.audioSyncTime += ms
  _cascade.audioSyncCount++
}
