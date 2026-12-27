/**
 * Drum pattern templates.
 *
 * @packageDocumentation
 */

import { gridFromPattern } from '../../probability/grid.js'
import type { PatternEntry } from '../types.js'

/**
 * Kick drum patterns.
 */
export const KICK_PATTERNS: PatternEntry[] = [
  {
    id: 'kick-four-on-floor',
    name: 'Four on Floor',
    features: { density: 0.25, variation: 0.0, syncopation: 0.0 },
    grid: gridFromPattern('x...x...x...x...'),
  },
  {
    id: 'kick-sparse',
    name: 'Sparse',
    features: { density: 0.125, variation: 0.1, syncopation: 0.2 },
    grid: gridFromPattern('x.......x.......'),
  },
  {
    id: 'kick-syncopated',
    name: 'Syncopated',
    features: { density: 0.3, variation: 0.3, syncopation: 0.5 },
    grid: gridFromPattern('x...x.x.x...x.x.'),
  },
  {
    id: 'kick-driving',
    name: 'Driving',
    features: { density: 0.4, variation: 0.2, syncopation: 0.3 },
    grid: gridFromPattern('x.x.x...x.x.x...'),
  },
]

/**
 * Snare patterns.
 */
export const SNARE_PATTERNS: PatternEntry[] = [
  {
    id: 'snare-backbeat',
    name: 'Backbeat',
    features: { density: 0.125, variation: 0.0, syncopation: 0.0 },
    grid: gridFromPattern('....x.......x...'),
  },
  {
    id: 'snare-ghost',
    name: 'With Ghosts',
    features: { density: 0.25, variation: 0.3, syncopation: 0.2 },
    grid: gridFromPattern('.3..x..3....x.3.'),
  },
]

/**
 * Hi-hat patterns.
 */
export const HAT_PATTERNS: PatternEntry[] = [
  {
    id: 'hat-eighth',
    name: 'Eighth Notes',
    features: { density: 0.5, variation: 0.0, syncopation: 0.0 },
    grid: gridFromPattern('x.x.x.x.x.x.x.x.'),
  },
  {
    id: 'hat-sixteenth',
    name: 'Sixteenth Notes',
    features: { density: 1.0, variation: 0.0, syncopation: 0.0 },
    grid: gridFromPattern('xxxxxxxxxxxxxxxx'),
  },
  {
    id: 'hat-offbeat',
    name: 'Offbeat',
    features: { density: 0.25, variation: 0.0, syncopation: 1.0 },
    grid: gridFromPattern('..x...x...x...x.'),
  },
]

/**
 * Tom patterns (for fills).
 */
export const TOM_PATTERNS: PatternEntry[] = [
  {
    id: 'tom-fill-basic',
    name: 'Basic Fill',
    features: { density: 0.5, variation: 0.8, syncopation: 0.0 },
    grid: gridFromPattern('........x.x.x.x.'),
  },
]

/**
 * All drum patterns combined.
 */
export const ALL_DRUM_PATTERNS: PatternEntry[] = [
  ...KICK_PATTERNS,
  ...SNARE_PATTERNS,
  ...HAT_PATTERNS,
  ...TOM_PATTERNS,
]
