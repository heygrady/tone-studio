/**
 * Play sounds by name, and start audio on the first gesture.
 *
 * This entry never loads Tone.js, so it can be part of the first page load. The
 * nodes that make the sound are in `./nodes`.
 *
 * @packageDocumentation
 */

export type {
  AudioHealthEvent,
  AudioHealthEventKind,
  AudioHealthSnapshot,
  AudioHealthState,
  AudioMonitor,
  AudioMonitorOptions,
} from './audio/createAudioMonitor.js'
export {
  createHealthLogger,
  type HealthLogger,
  type HealthLoggerOptions,
} from './audio/createHealthLogger.js'
export {
  measureBufferPeakDb,
  measureBufferRmsDb,
  NOMINAL_RMS_DBFS,
  type NormalizeBufferToRmsOptions,
  normalizeBufferToRms,
  type VelocityCurve,
  velocityToGain,
} from './gain.js'
export type {
  ParallelBlend,
  ParallelBlendOptions,
  SummingBus,
  SummingBusOptions,
  SummingLaw,
} from './nodes/summingBus.js'
export {
  AudioSession,
  type AudioSessionOptions,
} from './playback/AudioSession.js'
export {
  hold,
  type PlayOptions,
  play,
  registerPlayer,
  release,
  type SoundPlayer,
  setAudible,
} from './playback/soundBoard.js'
