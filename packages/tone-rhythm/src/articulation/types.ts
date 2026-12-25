/**
 * Articulation types for tone-rhythm.
 *
 * @packageDocumentation
 */

/**
 * Articulation style for note generation.
 * - staccato: Short, punchy notes (gate < 1.0)
 * - legato: Connected notes (gate = 1.0)
 * - overlap: Notes overlap (gate > 1.0), triggers portamento
 */
export type ArticulationStyle = 'staccato' | 'legato' | 'overlap'
