/**
 * The live room of the studio: MIDI in, sound out.
 *
 * What the instruments sound like is in `@heygrady/tone-rack/profiles`, which
 * does not load Tone.js.
 *
 * @packageDocumentation
 */

export * from './createBakedSynth.js'
export * from './createDrumMachine.js'
export * from './createEffects.js'
export * from './createEnsemble.js'
export * from './createSampler.js'
export * from './createSynth.js'
export * from './DrumMachine.js'
export * from './EffectsRack.js'
export type * from './Instrument.js'
export * from './profiles/index.js'
export * from './Sampler.js'
export * from './Synth.js'
export type { InstrumentProps } from './useInstrument.js'
