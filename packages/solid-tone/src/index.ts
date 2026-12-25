/**
 * Play sounds by name. This entry does not load Tone.js, so it can be part of
 * the first page load. The sounds themselves are built from `./components`.
 *
 * @packageDocumentation
 */

export { hold, type PlayOptions, play, release } from '@heygrady/tone-core'
export { LazyAudio, type LazyAudioProps } from './sound/LazyAudio.js'
