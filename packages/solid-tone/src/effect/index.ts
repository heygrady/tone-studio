/**
 * Effect components
 *
 * Core modulation effects:
 * - Chorus: Width and thickness via chorus effect
 * - Phaser: Swirling notch filter modulation
 * - Tremolo: Amplitude modulation (vintage amp effect)
 * - Vibrato: Pitch modulation (vocal/string effect)
 *
 * LFO/Envelope-driven effects:
 * - AutoFilter: Rhythmic sweeping filter (wah, wobble)
 * - AutoPanner: Automatic stereo panning
 * - AutoWah: Envelope-follower filter (funk guitar)
 *
 * Creative sound design effects:
 * - BitCrusher: Lo-fi bit depth reduction
 * - PitchShift: Pitch transposition and harmony
 * - StereoWidener: Stereo field enhancement
 * - Freeverb: Alternative Schroeder reverb
 *
 * Utility mixing effects:
 * - Limiter: Peak limiting (essential for master bus)
 * - Gate: Noise gate and rhythmic gating
 * - CrossFade: Dual-input DJ-style crossfader
 *
 * Other effects:
 * - Reverb: Convolution reverb
 * - FeedbackDelay: Delay with feedback loop
 * - PingPongDelay: Stereo ping-pong delay
 * - Filter: Biquad filter (lowpass, highpass, etc.)
 * - Compressor: Dynamic range compression
 * - EQ3: Three-band equalizer
 * - Distortion: Waveshaping distortion
 */

export * from './AutoFilter.js'
export * from './AutoPanner.js'
export * from './AutoWah.js'
export * from './BitCrusher.js'
export { Ceiling, type CeilingProps } from './Ceiling.js'
export * from './Chorus.js'
export * from './Compressor.js'
export * from './CrossFade.js'
export * from './Distortion.js'
export * from './EQ3.js'
export * from './FeedbackDelay.js'
export * from './Filter.js'
export * from './Freeverb.js'
export * from './Gate.js'
export * from './Limiter.js'
export * from './modulation-props.js'
export * from './Phaser.js'
export * from './PingPongDelay.js'
export * from './PitchShift.js'
export * from './props.js'
export * from './Reverb.js'
export * from './StereoWidener.js'
export * from './Tremolo.js'
export * from './utility-props.js'
export * from './Vibrato.js'
