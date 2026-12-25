/**
 * Drum rack components
 *
 * This module contains drum-specific Body-level components:
 * - DrumRack: Container that routes MIDI notes to pads
 * - DrumPad: Individual pad with its own signal chain
 *
 * Domain: Body (The "Instrument")
 *
 * @example
 * ```tsx
 * <DrumRack>
 *   <DrumPad note="C1" name="Kick">
 *     <Sampler id="kick" urls={{ C1: "kick.wav" }} />
 *   </DrumPad>
 *   <DrumPad note="D1" name="Snare">
 *     <Sampler id="snare" urls={{ D1: "snare.wav" }} />
 *   </DrumPad>
 *   <DrumPad note="F#1" name="Closed Hat" chokeGroup={1}>
 *     <Sampler id="hat-closed" urls={{ "F#1": "hat-closed.wav" }} />
 *   </DrumPad>
 *   <DrumPad note="A#1" name="Open Hat" chokeGroup={1}>
 *     <Sampler id="hat-open" urls={{ "A#1": "hat-open.wav" }} />
 *   </DrumPad>
 * </DrumRack>
 * ```
 */

export * from './context.js'
export * from './DrumPad.js'
export * from './DrumRack.js'
export * from './types.js'
