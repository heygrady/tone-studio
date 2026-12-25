/**
 * Chord graph topologies.
 *
 * Pre-defined chord progression graphs for different styles.
 */

import type { RawTopology } from './types'

/**
 * Synthwave chord progression topology.
 *
 * Based on common synthwave progressions with minor tonic.
 * Features the characteristic i - III - VI - VII progression
 * and related variations.
 *
 * Chord qualities:
 * - i: minor (tonic)
 * - III: major (relative major)
 * - IV: major (subdominant)
 * - VI: major (submediant)
 * - VII: major (subtonic)
 * - iv: minor (minor subdominant)
 * - v: minor (minor dominant)
 * - V: major (dominant)
 */
export const SYNTHWAVE_TOPOLOGY: RawTopology = {
  i: {
    quality: 'minor',
    edges: ['III', 'VI', 'VII', 'iv', 'v'],
  },
  III: {
    quality: 'major',
    edges: ['VI', 'VII', 'i', 'iv'],
  },
  IV: {
    quality: 'major',
    edges: ['V', 'i', 'III'],
  },
  VI: {
    quality: 'major',
    edges: ['VII', 'III', 'i', 'iv'],
  },
  VII: {
    quality: 'major',
    edges: ['i', 'III', 'VI'],
  },
  iv: {
    quality: 'minor',
    edges: ['V', 'i', 'VII', 'III'],
  },
  v: {
    quality: 'minor',
    edges: ['i', 'VI', 'IV'],
  },
  V: {
    quality: 'major',
    edges: ['i', 'VI'],
  },
}

/**
 * Chillwave chord progression topology.
 *
 * Minor-mode topology with dreamy, ambient characteristics.
 * Emphasizes smooth motion between III, VI, and VII.
 */
export const CHILLWAVE_TOPOLOGY: RawTopology = {
  i: { quality: 'minor', edges: ['III', 'VI', 'VII', 'iv', 'v'] },
  III: { quality: 'major', edges: ['VI', 'VII', 'i'] },
  iv: { quality: 'minor', edges: ['i', 'VII', 'III', 'VI', 'V'] },
  VI: { quality: 'major', edges: ['VII', 'III', 'i', 'iv'] },
  VII: { quality: 'major', edges: ['i', 'III', 'VI'] },
  v: { quality: 'minor', edges: ['i', 'VI'] },
  V: { quality: 'major', edges: ['i', 'VI'] },
}

/**
 * Pop major chord progression topology.
 *
 * Major-mode topology for pop-style progressions.
 * Features standard I-IV-V-vi relationships with common
 * secondary movements.
 */
export const POP_MAJOR_TOPOLOGY: RawTopology = {
  I: { quality: 'major', edges: ['IV', 'V', 'vi', 'ii', 'iii'] },
  ii: { quality: 'minor', edges: ['V', 'IV', 'I', 'vii'] },
  iii: { quality: 'minor', edges: ['vi', 'IV'] },
  IV: { quality: 'major', edges: ['V', 'I', 'vi', 'ii'] },
  V: { quality: 'major', edges: ['I', 'vi', 'IV'] },
  vi: { quality: 'minor', edges: ['IV', 'ii', 'V', 'I'] },
  vii: { quality: 'diminished', edges: ['I', 'iii'] },
}

/**
 * Get all chord IDs from topology.
 *
 * @param topology - Raw topology data
 * @returns Array of chord IDs
 */
export function getChordIds(topology: RawTopology): string[] {
  return Object.keys(topology)
}

/**
 * Get transitions from a chord.
 *
 * @param topology - Raw topology data
 * @param chordId - Source chord ID
 * @returns Array of target chord IDs
 */
export function getTransitions(
  topology: RawTopology,
  chordId: string
): string[] {
  return topology[chordId]?.edges ?? []
}

/**
 * Get chord quality from topology.
 *
 * @param topology - Raw topology data
 * @param chordId - Chord ID
 * @returns Quality string or 'major' as default
 */
export function getChordQuality(
  topology: RawTopology,
  chordId: string
): string {
  return topology[chordId]?.quality ?? 'major'
}
