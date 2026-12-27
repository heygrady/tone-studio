/**
 * Instruments and their effects, grouped.
 *
 * - DeviceChain: Container for grouping instruments and effects
 * - VoiceAllocator: Polyphonic voice management
 * - DrumRack/DrumPad: Container instrument for drum kits
 *
 * They play notes. Where the sound goes is up to the console.
 *
 * Domain: Body (The "Instrument")
 * - Operates in Signal
 * - Consumes Data (from Brain/Registry)
 * - Produces Audio
 */

export * from './DeviceChain.js'
export * from './DeviceChainContext.js'
export * from './drums/index.js'
export * from './props.js'
export * from './VoiceAllocator.js'
export * from './VoicePool.js'
