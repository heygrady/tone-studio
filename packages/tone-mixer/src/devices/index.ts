/**
 * Instruments and their effects, grouped.
 *
 * - DeviceChain: Container for grouping instruments and effects
 * - VoiceAllocator: Polyphonic voice management
 * - DrumRack/DrumPad: Container instrument for drum kits
 *
 * These are device/instrument concepts (MIDI/Note routing),
 * not audio signal routing. That lives in `routing` (Track, Bus, Send).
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
