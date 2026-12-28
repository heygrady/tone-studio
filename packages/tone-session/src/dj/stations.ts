import type { Moods, StyleName } from '@heygrady/tone-song'

export const DJ_STATION_IDS = [
  'synthwave-fm',
  'nightdrive-radio',
  'tron-grid',
  'outrun-arcade',
  'deep-space',
  'solar-flare',
  'forge-dark',
] as const

export type DjStationId = (typeof DJ_STATION_IDS)[number]

/** Valid rig IDs scheduled by DJ stations. */
export type DjRigId = 'nightdrive' | 'tron' | 'grid' | 'dreamwave' | 'outrun'

/** One stage in a DJ station's repeating 6-step Journey Arc. */
export interface JourneyStep {
  readonly id: 'warmup' | 'cruise' | 'lift' | 'peak' | 'cooldown' | 'hypnotic'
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
  readonly styles: readonly StyleName[]
  readonly rigs: readonly DjRigId[]
  readonly keys: readonly string[]
  readonly baseTempo: number
  readonly tempoRange: readonly [min: number, max: number]
  readonly maxTempoStep: number
  readonly arc: readonly JourneyStep[]
}

const DEFAULT_ARC: readonly JourneyStep[] = [
  {
    id: 'warmup',
    label: 'Warmup',
    moods: { energy: 0.42, brightness: 0.46, space: 0.72 },
    tempoOffset: -4,
  },
  {
    id: 'cruise',
    label: 'Cruise',
    moods: { energy: 0.58, brightness: 0.56, space: 0.62 },
    tempoOffset: 0,
  },
  {
    id: 'lift',
    label: 'Lift',
    moods: { energy: 0.74, brightness: 0.66, space: 0.52 },
    tempoOffset: 4,
  },
  {
    id: 'peak',
    label: 'Peak',
    moods: { energy: 0.9, brightness: 0.78, space: 0.42 },
    tempoOffset: 8,
  },
  {
    id: 'cooldown',
    label: 'Cooldown',
    moods: { energy: 0.48, brightness: 0.5, space: 0.74 },
    tempoOffset: -2,
  },
  {
    id: 'hypnotic',
    label: 'Hypnotic',
    moods: { energy: 0.62, brightness: 0.48, space: 0.7 },
    tempoOffset: -4,
  },
]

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
    arc: DEFAULT_ARC,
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
    arc: DEFAULT_ARC,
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
    arc: DEFAULT_ARC,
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
    arc: DEFAULT_ARC,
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
    baseTempo: 92,
    tempoRange: [78, 102],
    maxTempoStep: 8,
    arc: DEFAULT_ARC,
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
    arc: DEFAULT_ARC,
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
    arc: DEFAULT_ARC,
  },
}

export const getDjStation = (id: DjStationId): DjStation => DJ_STATIONS[id]
