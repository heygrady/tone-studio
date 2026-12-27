/**
 * The live room of the studio: MIDI in, sound out.
 *
 * What the instruments sound like is in `@heygrady/tone-rack/profiles`, which
 * does not load Tone.js.
 *
 * @packageDocumentation
 */

export * from './createSynth.js'
export type * from './Instrument.js'
export * from './profiles/index.js'
export * from './Synth.js'
