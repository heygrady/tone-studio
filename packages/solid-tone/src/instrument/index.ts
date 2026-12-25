/**
 * Instrument components
 *
 * - Synth: Basic subtractive synth
 * - PolySynth: Polyphonic wrapper for any voice type
 * - FMSynth: Frequency modulation synth
 * - AMSynth: Amplitude modulation synth
 * - DuoSynth: Dual voice synth for thick leads
 * - Sampler: Multi-sample instrument
 * - MembraneSynth: Drum membrane physical model (kicks, toms)
 * - MetalSynth: Metallic percussion (cymbals, hi-hats)
 * - PluckSynth: Plucked strings (guitar, harp)
 * - NoiseSynth: Noise synth with note tracking
 */

export * from './AMSynth.js'
export * from './DuoSynth.js'
export * from './FMSynth.js'
export * from './MembraneSynth.js'
export * from './MetalSynth.js'
export * from './NoiseSynth.js'
export * from './PluckSynth.js'
export * from './PolySynth.js'
export * from './props.js'
export * from './Sampler.js'
export * from './Synth.js'
