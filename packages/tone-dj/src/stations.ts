import type { Moods, StyleName } from '@heygrady/tone-song'

export const DJ_STATION_IDS = [
  'synthwave-fm',
  'nightdrive-radio',
  'tron-grid',
  'outrun-arcade',
  'deep-space',
  'solar-flare',
  'forge-dark',
  'french-disco',
  'space-prog',
] as const

export type DjStationId = (typeof DJ_STATION_IDS)[number]

/** Valid rig IDs scheduled by DJ stations. */
export type DjRigId =
  | 'nightdrive'
  | 'tron'
  | 'grid'
  | 'dreamwave'
  | 'outrun'
  | 'french-disco'
  | 'space-prog'

/** One stage in a DJ station's repeating Journey Arc. */
export interface JourneyStep {
  readonly id: string
  readonly label: string
  /** Target mood profile for this stage of the set. */
  readonly moods: Readonly<Partial<Moods>>
  /** Target tempo offset relative to station's base BPM. */
  readonly tempoOffset: number
}

export interface DjStation {
  readonly id: DjStationId
  readonly name: string
  readonly description: string
  readonly styles: readonly (StyleName | (string & {}))[]
  readonly rigs: readonly DjRigId[]
  readonly keys: readonly string[]
  readonly baseTempo: number
  readonly tempoRange: readonly [min: number, max: number]
  readonly maxTempoStep: number
  readonly arc: readonly JourneyStep[]
}

export const DJ_STATIONS: Readonly<Record<DjStationId, DjStation>> = {
  'synthwave-fm': {
    id: 'synthwave-fm',
    name: 'Synthwave FM',
    description:
      'Full-spectrum infinite synthwave radio spanning nocturnal highways, dreamwave, arcade outrun, and hybrid orchestral grids.',
    styles: ['nightdrive', 'dreamwave', 'outrun', 'starlight', 'grid'],
    rigs: ['nightdrive', 'tron', 'dreamwave', 'outrun'],
    keys: [
      'A minor',
      'C major',
      'D minor',
      'D dorian',
      'F minor',
      'G minor',
      'C minor',
      'E minor',
      'F lydian',
      'D major',
    ],
    baseTempo: 108,
    tempoRange: [94, 122],
    maxTempoStep: 8,
    arc: [
      {
        id: 'warmup',
        label: 'Sunset Warmup',
        moods: { energy: 0.44, brightness: 0.5, space: 0.72 },
        tempoOffset: -4,
      },
      {
        id: 'cruise',
        label: 'Neon Cruise',
        moods: { energy: 0.6, brightness: 0.56, space: 0.62 },
        tempoOffset: 0,
      },
      {
        id: 'lift',
        label: 'Highway Lift',
        moods: { energy: 0.74, brightness: 0.66, space: 0.52 },
        tempoOffset: 4,
      },
      {
        id: 'peak',
        label: 'Midnight Peak',
        moods: { energy: 0.9, brightness: 0.76, space: 0.42 },
        tempoOffset: 8,
      },
      {
        id: 'cooldown',
        label: 'Velvet Cooldown',
        moods: { energy: 0.48, brightness: 0.5, space: 0.74 },
        tempoOffset: -2,
      },
      {
        id: 'afterhours',
        label: 'Afterhours',
        moods: { energy: 0.58, brightness: 0.46, space: 0.72 },
        tempoOffset: -4,
      },
    ],
  },
  'nightdrive-radio': {
    id: 'nightdrive-radio',
    name: 'Night Drive',
    description:
      'Nocturnal highway journey with gated snares, warm FM/Moog basslines, and lush hall reverbs.',
    styles: ['nightdrive', 'dreamwave', 'starlight'],
    rigs: ['nightdrive', 'dreamwave'],
    keys: [
      'A minor',
      'D minor',
      'E minor',
      'F minor',
      'C minor',
      'D dorian',
      'G minor',
      'C major',
    ],
    baseTempo: 104,
    tempoRange: [92, 114],
    maxTempoStep: 8,
    arc: [
      {
        id: 'midnight',
        label: 'Midnight',
        moods: { energy: 0.42, brightness: 0.44, space: 0.78 },
        tempoOffset: -4,
      },
      {
        id: 'highway',
        label: 'Open Highway',
        moods: { energy: 0.56, brightness: 0.52, space: 0.7 },
        tempoOffset: 0,
      },
      {
        id: 'neon-rain',
        label: 'Neon Rain',
        moods: { energy: 0.66, brightness: 0.58, space: 0.74 },
        tempoOffset: 2,
      },
      {
        id: 'overpass',
        label: 'Overpass',
        moods: { energy: 0.76, brightness: 0.64, space: 0.6 },
        tempoOffset: 4,
      },
      {
        id: 'tunnel-echo',
        label: 'Tunnel Echo',
        moods: { energy: 0.52, brightness: 0.46, space: 0.82 },
        tempoOffset: -2,
      },
      {
        id: '3am',
        label: '3 AM',
        moods: { energy: 0.46, brightness: 0.4, space: 0.8 },
        tempoOffset: -4,
      },
    ],
  },
  'tron-grid': {
    id: 'tron-grid',
    name: 'Tron Grid',
    description:
      'Hybrid orchestral-electronic journey with bowed strings, deep sub-drone, and cinematic brass.',
    styles: ['grid', 'darksynth', 'ambient'],
    rigs: ['tron', 'grid'],
    keys: [
      'C minor',
      'D minor',
      'F minor',
      'G minor',
      'A minor',
      'D dorian',
      'Eb major',
      'Ab major',
    ],
    baseTempo: 110,
    tempoRange: [92, 124],
    maxTempoStep: 8,
    arc: [
      {
        id: 'boot',
        label: 'Boot Sequence',
        moods: { energy: 0.36, brightness: 0.42, space: 0.82 },
        tempoOffset: -8,
      },
      {
        id: 'the-grid',
        label: 'The Grid',
        moods: { energy: 0.58, brightness: 0.52, space: 0.68 },
        tempoOffset: -2,
      },
      {
        id: 'lightcycle',
        label: 'Lightcycle',
        moods: { energy: 0.78, brightness: 0.64, space: 0.54 },
        tempoOffset: 4,
      },
      {
        id: 'arena-clash',
        label: 'Arena Clash',
        moods: { energy: 0.92, brightness: 0.72, space: 0.44 },
        tempoOffset: 8,
      },
      {
        id: 'derezzed',
        label: 'Derezzed',
        moods: { energy: 0.68, brightness: 0.48, space: 0.64 },
        tempoOffset: 2,
      },
      {
        id: 'legacy',
        label: 'Legacy',
        moods: { energy: 0.44, brightness: 0.46, space: 0.84 },
        tempoOffset: -6,
      },
    ],
  },
  'outrun-arcade': {
    id: 'outrun-arcade',
    name: 'Outrun Arcade',
    description:
      'High-energy retro arcade outrun with rolling saws, bright leads, and punchy 80s drums.',
    styles: ['outrun', 'starlight', 'nightdrive'],
    rigs: ['outrun', 'nightdrive'],
    keys: [
      'A minor',
      'E minor',
      'G minor',
      'D minor',
      'C major',
      'F lydian',
      'G major',
      'D major',
    ],
    baseTempo: 118,
    tempoRange: [108, 130],
    maxTempoStep: 8,
    arc: [
      {
        id: 'ignition',
        label: 'Ignition',
        moods: { energy: 0.66, brightness: 0.68, space: 0.54 },
        tempoOffset: -2,
      },
      {
        id: 'coastline',
        label: 'Coastline',
        moods: { energy: 0.74, brightness: 0.72, space: 0.5 },
        tempoOffset: 0,
      },
      {
        id: 'turbo',
        label: 'Turbo',
        moods: { energy: 0.84, brightness: 0.78, space: 0.44 },
        tempoOffset: 4,
      },
      {
        id: 'overdrive',
        label: 'Overdrive',
        moods: { energy: 0.94, brightness: 0.84, space: 0.36 },
        tempoOffset: 8,
      },
      {
        id: 'final-lap',
        label: 'Final Lap',
        moods: { energy: 0.88, brightness: 0.8, space: 0.4 },
        tempoOffset: 6,
      },
      {
        id: 'sunset',
        label: 'Sunset',
        moods: { energy: 0.68, brightness: 0.66, space: 0.6 },
        tempoOffset: -2,
      },
    ],
  },
  'deep-space': {
    id: 'deep-space',
    name: 'Deep Space',
    description:
      'Atmospheric drift through cavernous pads, shimmering bells, and slow evolving harmonies.',
    styles: ['ambient', 'dreamwave', 'nightdrive'],
    rigs: ['dreamwave', 'tron'],
    keys: [
      'A minor',
      'D dorian',
      'F lydian',
      'C major',
      'E minor',
      'G minor',
      'C minor',
      'Eb major',
    ],
    baseTempo: 90,
    tempoRange: [78, 98],
    maxTempoStep: 4,
    arc: [
      {
        id: 'orbit',
        label: 'Orbit',
        moods: { energy: 0.24, brightness: 0.36, space: 0.86 },
        tempoOffset: -3,
      },
      {
        id: 'nebula',
        label: 'Nebula',
        moods: { energy: 0.32, brightness: 0.42, space: 0.9 },
        tempoOffset: -1,
      },
      {
        id: 'event-horizon',
        label: 'Event Horizon',
        moods: { energy: 0.42, brightness: 0.48, space: 0.84 },
        tempoOffset: 2,
      },
      {
        id: 'deep-drift',
        label: 'Deep Drift',
        moods: { energy: 0.36, brightness: 0.44, space: 0.92 },
        tempoOffset: 0,
      },
      {
        id: 'starlight',
        label: 'Starlight',
        moods: { energy: 0.46, brightness: 0.56, space: 0.82 },
        tempoOffset: 3,
      },
      {
        id: 'stillness',
        label: 'Stillness',
        moods: { energy: 0.22, brightness: 0.32, space: 0.9 },
        tempoOffset: -3,
      },
    ],
  },
  'solar-flare': {
    id: 'solar-flare',
    name: 'Solar Flare',
    description:
      'Radiant starlight synthwave with shimmering arps, soaring leads, and bright Lydian harmonies.',
    styles: ['starlight', 'dreamwave', 'outrun'],
    rigs: ['dreamwave', 'outrun'],
    keys: [
      'C major',
      'F lydian',
      'G major',
      'D major',
      'A minor',
      'E minor',
      'D dorian',
    ],
    baseTempo: 112,
    tempoRange: [100, 124],
    maxTempoStep: 8,
    arc: [
      {
        id: 'dawn',
        label: 'Dawn',
        moods: { energy: 0.46, brightness: 0.64, space: 0.72 },
        tempoOffset: -4,
      },
      {
        id: 'corona',
        label: 'Corona',
        moods: { energy: 0.62, brightness: 0.72, space: 0.64 },
        tempoOffset: 0,
      },
      {
        id: 'solar-wind',
        label: 'Solar Wind',
        moods: { energy: 0.74, brightness: 0.8, space: 0.58 },
        tempoOffset: 4,
      },
      {
        id: 'flare',
        label: 'Flare',
        moods: { energy: 0.86, brightness: 0.86, space: 0.48 },
        tempoOffset: 6,
      },
      {
        id: 'supernova',
        label: 'Supernova',
        moods: { energy: 0.92, brightness: 0.9, space: 0.44 },
        tempoOffset: 8,
      },
      {
        id: 'afterglow',
        label: 'Afterglow',
        moods: { energy: 0.5, brightness: 0.62, space: 0.78 },
        tempoOffset: -4,
      },
    ],
  },
  'forge-dark': {
    id: 'forge-dark',
    name: 'Forge Dark',
    description:
      'Driving darksynth and heavy industrial grids with brooding minor keys and relentless bass.',
    styles: ['darksynth', 'grid', 'outrun'],
    rigs: ['grid', 'tron'],
    keys: ['C minor', 'D minor', 'F minor', 'G minor', 'E minor', 'A minor'],
    baseTempo: 114,
    tempoRange: [102, 126],
    maxTempoStep: 8,
    arc: [
      {
        id: 'smolder',
        label: 'Smolder',
        moods: { energy: 0.56, brightness: 0.36, space: 0.62 },
        tempoOffset: -4,
      },
      {
        id: 'iron-grind',
        label: 'Iron Grind',
        moods: { energy: 0.74, brightness: 0.44, space: 0.48 },
        tempoOffset: 0,
      },
      {
        id: 'furnace',
        label: 'Furnace',
        moods: { energy: 0.86, brightness: 0.54, space: 0.4 },
        tempoOffset: 4,
      },
      {
        id: 'meltdown',
        label: 'Meltdown',
        moods: { energy: 0.96, brightness: 0.64, space: 0.32 },
        tempoOffset: 8,
      },
      {
        id: 'sub-bass',
        label: 'Sub Bass',
        moods: { energy: 0.68, brightness: 0.32, space: 0.58 },
        tempoOffset: -2,
      },
      {
        id: 'ash',
        label: 'Ash',
        moods: { energy: 0.48, brightness: 0.3, space: 0.72 },
        tempoOffset: -6,
      },
    ],
  },
  'french-disco': {
    id: 'french-disco',
    name: 'French Disco',
    description:
      'Chic, Daft Punk, Parcels, and Todd Terje: crisp LinnDrum grooves, slap bass, auto-pan Rhodes, and AutoWah funk Strat.',
    styles: ['disco', 'nightdrive'],
    rigs: ['french-disco'],
    keys: [
      'A minor',
      'D dorian',
      'E minor',
      'C major',
      'F major',
      'G major',
      'G minor',
      'D minor',
    ],
    baseTempo: 118,
    tempoRange: [114, 124],
    maxTempoStep: 4,
    arc: [
      {
        id: 'velvet-floor',
        label: 'Velvet Floor',
        moods: { energy: 0.54, brightness: 0.58, space: 0.58 },
        tempoOffset: -4,
      },
      {
        id: 'mirrorball',
        label: 'Mirrorball',
        moods: { energy: 0.68, brightness: 0.66, space: 0.52 },
        tempoOffset: -2,
      },
      {
        id: 'paris-groove',
        label: 'Paris Groove',
        moods: { energy: 0.78, brightness: 0.74, space: 0.48 },
        tempoOffset: 0,
      },
      {
        id: 'french-touch',
        label: 'French Touch',
        moods: { energy: 0.88, brightness: 0.8, space: 0.44 },
        tempoOffset: 4,
      },
      {
        id: 'champagne-break',
        label: 'Champagne Break',
        moods: { energy: 0.6, brightness: 0.62, space: 0.62 },
        tempoOffset: -2,
      },
      {
        id: 'closing-strut',
        label: 'Closing Strut',
        moods: { energy: 0.72, brightness: 0.68, space: 0.56 },
        tempoOffset: 0,
      },
    ],
  },
  'space-prog': {
    id: 'space-prog',
    name: 'Space Prog',
    description:
      '80s Pink Floyd-inspired space-prog synth-rock: slow Leslie Hammond B3, phaser Strat arpeggios, and soaring Gilmour lead through Muff and tape delay.',
    styles: ['space-prog', 'ambient'],
    rigs: ['space-prog'],
    keys: [
      'G minor',
      'D dorian',
      'E minor',
      'A minor',
      'C minor',
      'G major',
      'F lydian',
    ],
    baseTempo: 86,
    tempoRange: [76, 100],
    maxTempoStep: 6,
    arc: [
      {
        id: 'breathe',
        label: 'Breathe',
        moods: { energy: 0.34, brightness: 0.42, space: 0.86 },
        tempoOffset: -8,
      },
      {
        id: 'shine-on',
        label: 'Shine On',
        moods: { energy: 0.48, brightness: 0.5, space: 0.82 },
        tempoOffset: -4,
      },
      {
        id: 'horizon',
        label: 'Horizon',
        moods: { energy: 0.58, brightness: 0.56, space: 0.76 },
        tempoOffset: 0,
      },
      {
        id: 'ascent',
        label: 'Ascent',
        moods: { energy: 0.74, brightness: 0.66, space: 0.7 },
        tempoOffset: 6,
      },
      {
        id: 'eclipse',
        label: 'Eclipse',
        moods: { energy: 0.52, brightness: 0.46, space: 0.88 },
        tempoOffset: -2,
      },
      {
        id: 'after-echo',
        label: 'After Echo',
        moods: { energy: 0.36, brightness: 0.4, space: 0.9 },
        tempoOffset: -8,
      },
    ],
  },
}

export const getDjStation = (id: DjStationId): DjStation => DJ_STATIONS[id]
