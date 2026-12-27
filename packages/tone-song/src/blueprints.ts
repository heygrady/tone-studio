import type { StyleName } from './reinterpretSheet.js'

/** Style-specific keys, tempo pocket, and curated pattern pools for `assembleSong`. */
export interface StyleBlueprint {
  readonly keys: readonly string[]
  readonly tempo: readonly [number, number]
  readonly drums: readonly string[]
  readonly calmDrums: readonly string[]
  readonly fills: readonly string[]
  readonly bass: readonly string[]
  readonly introBass: readonly string[]
  readonly chords: readonly string[]
  readonly introChords: readonly string[]
  readonly arp: readonly string[]
  readonly introArp: readonly string[]
  readonly leads: readonly string[]
  readonly hasDrums: boolean
}

/** Built-in blueprints keyed by canonical `StyleName`. */
export const STYLE_BLUEPRINTS: Record<StyleName, StyleBlueprint> = {
  nightdrive: {
    keys: ['A minor', 'D minor', 'F minor', 'G minor', 'C minor', 'E minor'],
    tempo: [94, 106],
    drums: ['drive-1', 'cruise-1', 'drive-2', 'pulse-drums-1'],
    calmDrums: ['half-1', 'soft-1', 'pulse-drums-1'],
    fills: ['toms-1', 'lift-1', 'thunder-1', 'whisper-1', 'gap-1'],
    bass: ['roll-1', 'glide-1', 'octaves-1', 'bounce-1', 'climb-1'],
    introBass: ['pedal-turn-1', 'sub-pulse-1', 'drone-1'],
    chords: ['hold-1', 'swell-1', 'anthem-1', 'push-1'],
    introChords: ['swell-1', 'solemn-1', 'hold-1'],
    arp: ['motor-1', 'orbit-arp-1', 'wave-1', 'spiral-1', 'gleam-1'],
    introArp: ['wave-1', 'orbit-arp-1', 'drift-arp-1', 'rain-1'],
    leads: [
      'skyline-lead-1',
      'soar-lead-1',
      'requiem-1',
      'rain-hook-1',
      'starway-lead-1',
    ],
    hasDrums: true,
  },
  grid: {
    keys: ['C minor', 'G minor', 'A minor', 'D minor', 'D dorian'],
    tempo: [94, 114],
    drums: ['pulse-drums-1', 'taiko-1', 'drive-2', 'soar-1'],
    calmDrums: ['taiko-1', 'pulse-drums-1', 'half-1'],
    fills: ['thunder-1', 'build-1', 'lift-1', 'cascade-1'],
    bass: ['sub-pulse-1', 'roll-1', 'gallop-1', 'climb-1'],
    introBass: ['sub-pulse-1', 'pedal-turn-1', 'drone-1'],
    chords: ['solemn-1', 'anthem-1', 'hold-1', 'swell-1'],
    introChords: ['solemn-1', 'swell-1'],
    arp: ['motor-1', 'spiral-1', 'dart-1', 'gleam-1'],
    introArp: ['motor-1', 'spiral-1', 'drift-arp-1'],
    leads: ['fanfare-1', 'soar-lead-1', 'requiem-1', 'apex-1', 'strike-1'],
    hasDrums: true,
  },
  outrun: {
    keys: ['A minor', 'E minor', 'D minor', 'C major', 'F lydian'],
    tempo: [100, 118],
    drums: ['drive-1', 'drive-2', 'cruise-1', 'soar-1'],
    calmDrums: ['half-1', 'walk-1', 'toms-groove-1'],
    fills: ['toms-1', 'snares-1', 'lift-1', 'gap-1', 'cascade-1'],
    bass: ['roll-1', 'octaves-1', 'gallop-1', 'climb-1', 'bounce-1'],
    introBass: ['glide-1', 'pedal-turn-1', 'breathe-1'],
    chords: ['hold-1', 'push-1', 'pulse-1', 'anthem-1', 'clave-1'],
    introChords: ['hold-1', 'swell-1', 'breathe-chords-1'],
    arp: ['rise-1', 'orbit-arp-1', 'wave-1', 'pendulum-1', 'gleam-1'],
    introArp: ['wave-1', 'orbit-arp-1', 'spark-1'],
    leads: [
      'starway-lead-1',
      'skyline-lead-1',
      'soar-lead-1',
      'apex-1',
      'hook-1',
    ],
    hasDrums: true,
  },
  ambient: {
    keys: ['A minor', 'G minor', 'D dorian', 'F lydian', 'C major'],
    tempo: [70, 86],
    drums: [],
    calmDrums: [],
    fills: [],
    bass: ['drone-1', 'breathe-1', 'pedal-turn-1'],
    introBass: ['drone-1', 'pedal-turn-1'],
    chords: ['swell-1', 'halo-1', 'solemn-1'],
    introChords: ['halo-1', 'solemn-1', 'swell-1'],
    arp: ['rain-1', 'drift-arp-1', 'wave-1'],
    introArp: ['rain-1', 'drift-arp-1'],
    leads: ['sigh-1', 'echo-1', 'requiem-1', 'rain-hook-1'],
    hasDrums: false,
  },
  dreamwave: {
    keys: ['D dorian', 'A minor', 'D minor', 'C major', 'F lydian'],
    tempo: [84, 98],
    drums: ['half-1', 'walk-1', 'soft-1'],
    calmDrums: ['soft-1', 'half-1'],
    fills: ['whisper-1', 'bell-1', 'toms-1'],
    bass: ['glide-1', 'breathe-1', 'step-1', 'pedal-turn-1'],
    introBass: ['drone-1', 'pedal-turn-1'],
    chords: ['swell-1', 'breathe-chords-1', 'hold-1', 'solemn-1'],
    introChords: ['swell-1', 'halo-1', 'solemn-1'],
    arp: ['wave-1', 'drift-arp-1', 'orbit-arp-1', 'rain-1'],
    introArp: ['rain-1', 'drift-arp-1'],
    leads: ['rain-hook-1', 'requiem-1', 'horizon-lead-1', 'echo-1', 'sigh-1'],
    hasDrums: true,
  },
  darksynth: {
    keys: ['E minor', 'C minor', 'G minor', 'F minor', 'D minor'],
    tempo: [110, 128],
    drums: ['rush-1', 'break-1', 'toms-groove-1', 'drive-2'],
    calmDrums: ['toms-groove-1', 'pulse-drums-1'],
    fills: ['stutter-1', 'cascade-1', 'build-1', 'thunder-1', 'gap-1'],
    bass: ['stab-1', 'gallop-1', 'roll-1', 'climb-1'],
    introBass: ['stab-1', 'sub-pulse-1', 'pedal-turn-1'],
    chords: ['chop-1', 'clave-1', 'push-1', 'anthem-1'],
    introChords: ['push-1', 'solemn-1', 'hold-1'],
    arp: ['dart-1', 'fall-1', 'spiral-1', 'motor-1'],
    introArp: ['fall-1', 'motor-1'],
    leads: ['strike-1', 'stride-1', 'apex-1', 'soar-lead-1'],
    hasDrums: true,
  },
  starlight: {
    keys: ['C major', 'D major', 'F lydian'],
    tempo: [104, 120],
    drums: ['soar-1', 'cruise-1', 'walk-1'],
    calmDrums: ['walk-1', 'taiko-1', 'half-1'],
    fills: ['bell-1', 'lift-1', 'thunder-1', 'build-1'],
    bass: ['bounce-1', 'octaves-1', 'climb-1', 'step-1'],
    introBass: ['pedal-turn-1', 'sub-pulse-1', 'breathe-1'],
    chords: ['anthem-1', 'breathe-chords-1', 'push-1', 'solemn-1'],
    introChords: ['swell-1', 'breathe-chords-1', 'solemn-1'],
    arp: ['gleam-1', 'orbit-arp-1', 'spiral-1', 'rise-1'],
    introArp: ['gleam-1', 'drift-arp-1'],
    leads: ['starway-lead-1', 'beacon-1', 'fanfare-1', 'apex-1', 'soar-lead-1'],
    hasDrums: true,
  },
}
