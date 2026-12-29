/**
 * Time signature and step-grid meter specifications for multi-genre sequencing.
 *
 * @packageDocumentation
 */

/** Subdivision unit affected by swing timing offsets. */
export type SwingSubdivision = '8n' | '16n' | '8t'

/** Complete bar-grid specification for a musical meter. */
export interface MeterSpec {
  /** Time signature numerator (e.g. 4 in 4/4, 6 in 6/8, 7 in 7/8). */
  readonly numerator: number
  /** Time signature denominator (e.g. 4 for quarter-note, 8 for eighth-note). */
  readonly denominator: number
  /** Total discrete sequencer steps per bar. */
  readonly stepsPerBar: number
  /** Musical beats per bar used to compute step duration from BPM. */
  readonly beatsPerBar: number
  /** Primary metric accent step indices within a bar (0-indexed). */
  readonly accentSteps: readonly number[]
  /** Subdivision unit delayed by swing. */
  readonly swingSubdivision: SwingSubdivision
}

/** Standard 4/4 common time (16 sixteenth-note steps, 4 quarter-note beats). */
export const METER_4_4: MeterSpec = {
  numerator: 4,
  denominator: 4,
  stepsPerBar: 16,
  beatsPerBar: 4,
  accentSteps: [0, 8],
  swingSubdivision: '16n',
}

/** 3/4 waltz time (12 sixteenth-note steps, 3 quarter-note beats). */
export const METER_3_4: MeterSpec = {
  numerator: 3,
  denominator: 4,
  stepsPerBar: 12,
  beatsPerBar: 3,
  accentSteps: [0, 4, 8],
  swingSubdivision: '16n',
}

/** 6/8 compound duple time (12 sixteenth-note steps, 2 dotted-quarter beats). */
export const METER_6_8: MeterSpec = {
  numerator: 6,
  denominator: 8,
  stepsPerBar: 12,
  beatsPerBar: 2,
  accentSteps: [0, 6],
  swingSubdivision: '8t',
}

/** 5/4 quintuple time (20 sixteenth-note steps, 5 quarter-note beats, 3+2 grouping). */
export const METER_5_4: MeterSpec = {
  numerator: 5,
  denominator: 4,
  stepsPerBar: 20,
  beatsPerBar: 5,
  accentSteps: [0, 12],
  swingSubdivision: '16n',
}

/** 7/8 asymmetric time (14 sixteenth-note steps, 7 eighth-note beats, 3+2+2 grouping). */
export const METER_7_8: MeterSpec = {
  numerator: 7,
  denominator: 8,
  stepsPerBar: 14,
  beatsPerBar: 7,
  accentSteps: [0, 6, 10],
  swingSubdivision: '8n',
}

/** Registry of built-in meter specifications keyed by time signature label. */
export const METERS = {
  '4/4': METER_4_4,
  '3/4': METER_3_4,
  '6/8': METER_6_8,
  '5/4': METER_5_4,
  '7/8': METER_7_8,
} as const satisfies Record<string, MeterSpec>

export type MeterName = keyof typeof METERS
