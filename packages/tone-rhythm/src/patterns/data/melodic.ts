/**
 * Melodic pattern templates (bass, arps, leads).
 *
 * @packageDocumentation
 */

import { gridFromPattern } from '../../probability/grid.js'
import type { PatternEntry } from '../types.js'

/**
 * Bass patterns.
 */
export const BASS_PATTERNS: PatternEntry[] = [
  {
    id: 'bass-root',
    name: 'Root Notes',
    features: { density: 0.25, variation: 0.0, syncopation: 0.0 },
    grid: gridFromPattern('x...x...x...x...'),
    notes: [0, 0, 0, 0], // Root only
  },
  {
    id: 'bass-octave',
    name: 'Octave Pulse',
    features: { density: 0.5, variation: 0.1, syncopation: 0.1 },
    grid: gridFromPattern('x...x.x.x...x.x.'),
    notes: [0, 0, 7, 0, 0, 0, 7, 0], // Root and the root an octave above (7 scale steps)
  },
  {
    id: 'bass-walking',
    name: 'Walking',
    features: { density: 0.4, variation: 0.5, syncopation: 0.3 },
    grid: gridFromPattern('x..x..x.x..x..x.'),
    notes: [0, 2, 4, 0, 0, 2, 4, 5], // Scale degrees
  },
]

/**
 * Arpeggio patterns.
 */
export const ARP_PATTERNS: PatternEntry[] = [
  {
    id: 'arp-up',
    name: 'Up',
    features: { density: 0.5, variation: 0.0, syncopation: 0.0 },
    grid: gridFromPattern('x.x.x.x.x.x.x.x.'),
    notes: [0, 1, 2, 0, 1, 2, 0, 1], // Chord tones
  },
  {
    id: 'arp-synth',
    name: 'Synth Wave',
    features: { density: 0.75, variation: 0.2, syncopation: 0.3 },
    grid: gridFromPattern('x.xx.x.xx.xx.x.x'),
    notes: [0, 1, 2, 1, 0, 2, 1, 0, 1, 2, 1, 0],
  },
]

/**
 * Lead melody patterns.
 */
export const LEAD_PATTERNS: PatternEntry[] = [
  {
    id: 'lead-sparse',
    name: 'Sparse',
    features: { density: 0.2, variation: 0.3, syncopation: 0.2 },
    grid: gridFromPattern('x.....x.....x...'),
  },
  {
    id: 'lead-active',
    name: 'Active',
    features: { density: 0.5, variation: 0.5, syncopation: 0.4 },
    grid: gridFromPattern('x..x.x..x.x..x..'),
  },
]

/**
 * All melodic patterns combined.
 */
export const ALL_MELODIC_PATTERNS: PatternEntry[] = [
  ...BASS_PATTERNS,
  ...ARP_PATTERNS,
  ...LEAD_PATTERNS,
]
