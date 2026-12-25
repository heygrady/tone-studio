/**
 * Play sounds by name, and start audio on the first gesture.
 *
 * This entry never loads Tone.js, so it can be part of the first page load. The
 * nodes that make the sound are in `./nodes`.
 *
 * @packageDocumentation
 */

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
