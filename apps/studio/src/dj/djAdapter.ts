import type { Rig, SoundMoods } from '@heygrady/tone-session'
import {
  dreamwave,
  grid,
  nightdrive,
  outrun,
  tron,
} from '@heygrady/tone-session/rigs'
import {
  assembleSongWithMotifs,
  type FormName,
  type Moods,
  type SongSheet,
  type StyleName,
} from '@heygrady/tone-song'
import { library } from '@heygrady/tone-song/outrun'

export type DjStationId =
  | 'synthwave-fm'
  | 'nightdrive-radio'
  | 'tron-grid'
  | 'outrun-arcade'
  | 'deep-space'

export type DjTransitionStyle =
  | 'riser-drop'
  | 'bass-swap'
  | 'filter-wash'
  | 'ambient-bridge'

export type DjRigId = 'nightdrive' | 'tron' | 'dreamwave' | 'grid' | 'outrun'

export interface DjJourneyStage {
  readonly id: string
  readonly label: string
  readonly styles: readonly StyleName[]
  readonly rigs: readonly DjRigId[]
  readonly moods: SoundMoods
  readonly targetBpm: number
}

export interface DjStation {
  readonly id: DjStationId
  readonly label: string
  readonly shortLabel: string
  readonly tagline: string
  readonly arc: readonly DjJourneyStage[]
}

export const TRANSITION_LABELS: Readonly<Record<DjTransitionStyle, string>> = {
  'riser-drop': 'Riser Drop',
  'bass-swap': 'Bass Swap',
  'filter-wash': 'Filter Wash',
  'ambient-bridge': 'Ambient Bridge',
}

export const DJ_TELEMETRY_TAGS = [
  'clipped',
  'repetitive',
  'clash',
  'transition',
  'bass',
  'mix',
] as const

export type DjTelemetryTag = (typeof DJ_TELEMETRY_TAGS)[number]

export const DJ_TRACK_LENGTHS = [32, 48, 64] as const

export const DJ_STATIONS: readonly DjStation[] = [
  {
    id: 'synthwave-fm',
    label: 'Synthwave FM',
    shortLabel: 'Synthwave FM',
    tagline: 'Infinite full-spectrum nocturnal radio',
    arc: [
      {
        id: 'warmup',
        label: 'Warmup',
        styles: ['dreamwave', 'nightdrive'],
        rigs: ['dreamwave', 'nightdrive'],
        moods: { energy: 0.44, brightness: 0.46, space: 0.74 },
        targetBpm: 94,
      },
      {
        id: 'cruise',
        label: 'Cruise',
        styles: ['nightdrive', 'starlight'],
        rigs: ['nightdrive', 'dreamwave'],
        moods: { energy: 0.62, brightness: 0.56, space: 0.68 },
        targetBpm: 102,
      },
      {
        id: 'lift',
        label: 'Lift',
        styles: ['starlight', 'outrun'],
        rigs: ['outrun', 'nightdrive'],
        moods: { energy: 0.76, brightness: 0.68, space: 0.54 },
        targetBpm: 110,
      },
      {
        id: 'peak',
        label: 'Peak',
        styles: ['outrun', 'grid'],
        rigs: ['outrun', 'tron'],
        moods: { energy: 0.9, brightness: 0.74, space: 0.42 },
        targetBpm: 118,
      },
      {
        id: 'cooldown',
        label: 'Cooldown',
        styles: ['grid', 'dreamwave'],
        rigs: ['tron', 'dreamwave'],
        moods: { energy: 0.58, brightness: 0.5, space: 0.72 },
        targetBpm: 104,
      },
      {
        id: 'hypnotic',
        label: 'Hypnotic',
        styles: ['nightdrive', 'dreamwave'],
        rigs: ['nightdrive', 'tron'],
        moods: { energy: 0.52, brightness: 0.44, space: 0.8 },
        targetBpm: 96,
      },
    ],
  },
  {
    id: 'nightdrive-radio',
    label: 'Night Drive',
    shortLabel: 'Night Drive',
    tagline: 'Rain-slick highway FM at 2 AM',
    arc: [
      {
        id: 'warmup',
        label: 'Warmup',
        styles: ['dreamwave'],
        rigs: ['dreamwave'],
        moods: { energy: 0.4, brightness: 0.42, space: 0.8 },
        targetBpm: 90,
      },
      {
        id: 'cruise',
        label: 'Cruise',
        styles: ['nightdrive'],
        rigs: ['nightdrive'],
        moods: { energy: 0.56, brightness: 0.5, space: 0.74 },
        targetBpm: 98,
      },
      {
        id: 'lift',
        label: 'Lift',
        styles: ['nightdrive', 'starlight'],
        rigs: ['nightdrive'],
        moods: { energy: 0.68, brightness: 0.6, space: 0.64 },
        targetBpm: 104,
      },
      {
        id: 'peak',
        label: 'Peak',
        styles: ['starlight', 'nightdrive'],
        rigs: ['nightdrive', 'dreamwave'],
        moods: { energy: 0.78, brightness: 0.66, space: 0.58 },
        targetBpm: 108,
      },
      {
        id: 'cooldown',
        label: 'Cooldown',
        styles: ['dreamwave'],
        rigs: ['dreamwave'],
        moods: { energy: 0.48, brightness: 0.46, space: 0.8 },
        targetBpm: 96,
      },
      {
        id: 'hypnotic',
        label: 'Hypnotic',
        styles: ['nightdrive'],
        rigs: ['nightdrive'],
        moods: { energy: 0.5, brightness: 0.44, space: 0.78 },
        targetBpm: 92,
      },
    ],
  },
  {
    id: 'tron-grid',
    label: 'Tron Grid',
    shortLabel: 'Tron Grid',
    tagline: 'Hybrid strings, sub bass, cinematic drive',
    arc: [
      {
        id: 'warmup',
        label: 'Warmup',
        styles: ['ambient', 'grid'],
        rigs: ['grid', 'tron'],
        moods: { energy: 0.36, brightness: 0.38, space: 0.84 },
        targetBpm: 92,
      },
      {
        id: 'cruise',
        label: 'Cruise',
        styles: ['grid'],
        rigs: ['tron'],
        moods: { energy: 0.58, brightness: 0.5, space: 0.7 },
        targetBpm: 100,
      },
      {
        id: 'lift',
        label: 'Lift',
        styles: ['grid', 'darksynth'],
        rigs: ['tron', 'grid'],
        moods: { energy: 0.74, brightness: 0.6, space: 0.58 },
        targetBpm: 108,
      },
      {
        id: 'peak',
        label: 'Peak',
        styles: ['darksynth'],
        rigs: ['tron'],
        moods: { energy: 0.92, brightness: 0.68, space: 0.44 },
        targetBpm: 116,
      },
      {
        id: 'cooldown',
        label: 'Cooldown',
        styles: ['grid'],
        rigs: ['grid'],
        moods: { energy: 0.52, brightness: 0.44, space: 0.76 },
        targetBpm: 102,
      },
      {
        id: 'hypnotic',
        label: 'Hypnotic',
        styles: ['ambient'],
        rigs: ['tron'],
        moods: { energy: 0.42, brightness: 0.38, space: 0.86 },
        targetBpm: 94,
      },
    ],
  },
  {
    id: 'outrun-arcade',
    label: 'Outrun Arcade',
    shortLabel: 'Outrun',
    tagline: 'Bright leads, punchy arps, sunset chrome',
    arc: [
      {
        id: 'warmup',
        label: 'Warmup',
        styles: ['starlight'],
        rigs: ['nightdrive', 'outrun'],
        moods: { energy: 0.6, brightness: 0.64, space: 0.6 },
        targetBpm: 106,
      },
      {
        id: 'cruise',
        label: 'Cruise',
        styles: ['outrun'],
        rigs: ['outrun'],
        moods: { energy: 0.74, brightness: 0.7, space: 0.5 },
        targetBpm: 114,
      },
      {
        id: 'lift',
        label: 'Lift',
        styles: ['starlight', 'outrun'],
        rigs: ['outrun'],
        moods: { energy: 0.84, brightness: 0.76, space: 0.44 },
        targetBpm: 120,
      },
      {
        id: 'peak',
        label: 'Peak',
        styles: ['outrun'],
        rigs: ['outrun'],
        moods: { energy: 0.94, brightness: 0.82, space: 0.36 },
        targetBpm: 124,
      },
      {
        id: 'cooldown',
        label: 'Cooldown',
        styles: ['nightdrive'],
        rigs: ['nightdrive'],
        moods: { energy: 0.64, brightness: 0.58, space: 0.64 },
        targetBpm: 110,
      },
      {
        id: 'hypnotic',
        label: 'Hypnotic',
        styles: ['starlight'],
        rigs: ['outrun', 'nightdrive'],
        moods: { energy: 0.68, brightness: 0.64, space: 0.58 },
        targetBpm: 108,
      },
    ],
  },
  {
    id: 'deep-space',
    label: 'Deep Space',
    shortLabel: 'Deep Space',
    tagline: 'Slow drifting pads and warm VHS tape',
    arc: [
      {
        id: 'warmup',
        label: 'Warmup',
        styles: ['ambient'],
        rigs: ['dreamwave'],
        moods: { energy: 0.24, brightness: 0.34, space: 0.88 },
        targetBpm: 78,
      },
      {
        id: 'cruise',
        label: 'Cruise',
        styles: ['dreamwave', 'ambient'],
        rigs: ['dreamwave', 'tron'],
        moods: { energy: 0.34, brightness: 0.42, space: 0.84 },
        targetBpm: 84,
      },
      {
        id: 'lift',
        label: 'Lift',
        styles: ['nightdrive', 'dreamwave'],
        rigs: ['tron', 'dreamwave'],
        moods: { energy: 0.44, brightness: 0.48, space: 0.8 },
        targetBpm: 90,
      },
      {
        id: 'peak',
        label: 'Peak',
        styles: ['dreamwave'],
        rigs: ['dreamwave'],
        moods: { energy: 0.52, brightness: 0.54, space: 0.76 },
        targetBpm: 94,
      },
      {
        id: 'cooldown',
        label: 'Cooldown',
        styles: ['ambient'],
        rigs: ['tron'],
        moods: { energy: 0.3, brightness: 0.36, space: 0.88 },
        targetBpm: 82,
      },
      {
        id: 'hypnotic',
        label: 'Hypnotic',
        styles: ['ambient', 'dreamwave'],
        rigs: ['dreamwave'],
        moods: { energy: 0.26, brightness: 0.34, space: 0.9 },
        targetBpm: 78,
      },
    ],
  },
]

const RIG_MAP: Readonly<Record<DjRigId, Rig>> = {
  nightdrive,
  tron,
  dreamwave,
  grid,
  outrun,
}

export function getRig(id: DjRigId): Rig {
  return RIG_MAP[id]
}

export interface DjSectionSpan {
  readonly name: string
  readonly role: string
  readonly startBar: number
  readonly bars: number
}

export interface DjTrack {
  readonly index: number
  readonly seed: string
  readonly sheet: SongSheet
  readonly style: StyleName
  readonly form: FormName
  readonly rigId: DjRigId
  readonly key: string
  readonly tempo: number
  readonly keyRelation: string
  readonly bpmDelta: number
  readonly transitionStyle: DjTransitionStyle
  readonly arcStageIndex: number
  readonly sections: readonly DjSectionSpan[]
  readonly activePatterns: Readonly<Record<string, string>>
}

export interface DjSnapshot {
  readonly station: DjStation
  readonly barsPerTrack: number
  readonly barInTrack: number
  readonly totalBars: number
  readonly barsToTransition: number
  readonly inTransitionZone: boolean
  readonly current: DjTrack
  readonly next: DjTrack
  readonly history: readonly DjTrack[]
}

export interface DjTelemetryEvent {
  readonly id: string
  readonly at: string
  readonly kind: 'sounds-bad' | 'sounds-good'
  readonly tags: readonly DjTelemetryTag[]
  readonly note?: string
  readonly stationId: DjStationId
  readonly barsPerTrack: number
  readonly barInTrack: number
  readonly track: {
    readonly index: number
    readonly name: string
    readonly seed: string
    readonly style: StyleName
    readonly form: FormName
    readonly key: string
    readonly tempo: number
    readonly rig: DjRigId
    readonly transitionStyle: DjTransitionStyle
  }
  readonly nextTrack: {
    readonly name: string
    readonly style: StyleName
    readonly key: string
    readonly tempo: number
    readonly rig: DjRigId
    readonly keyRelation: string
  }
  readonly moods: Partial<Moods>
}

const TELEMETRY_STORAGE_KEY = 'tone-studio.dj-telemetry.v1'

const TRANSITION_CYCLE: readonly DjTransitionStyle[] = [
  'riser-drop',
  'bass-swap',
  'filter-wash',
  'ambient-bridge',
]

const FORMS_CYCLE: readonly FormName[] = [
  'progressive',
  'verse-chorus',
  'driving-opener',
  'ambient-drift',
]

const KEY_RELATIONS = [
  'Same Key',
  'Relative Minor',
  '+5th Lift',
  '-5th Warm',
  'Relative Major',
  'Modal Shift',
] as const

const HARMONIC_KEYS = [
  'A minor',
  'C major',
  'E minor',
  'D minor',
  'F major',
  'G minor',
  'D dorian',
  'C minor',
] as const

function hashInt(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function buildSectionSpans(sheet: SongSheet): readonly DjSectionSpan[] {
  let cursor = 0
  return sheet.sections.map((section) => {
    const bars = section.bars
    const span: DjSectionSpan = {
      name: section.name,
      role: section.role ?? section.name,
      startBar: cursor,
      bars,
    }
    cursor += bars
    return span
  })
}

function extractActivePatterns(
  sheet: SongSheet
): Readonly<Record<string, string>> {
  const first = sheet.sections[0]
  if (first === undefined) return {}
  const map: Record<string, string> = {}
  for (const part of [
    'drums',
    'bass',
    'chords',
    'arp',
    'lead',
    'fill',
  ] as const) {
    const layer = first.layers[part]
    if (layer === undefined) continue
    if (typeof layer === 'string') {
      map[part] = layer
    } else if (Array.isArray(layer) && layer.length > 0) {
      map[part] = String(layer[0])
    } else if (typeof layer === 'object' && 'pattern' in layer) {
      const pattern = (layer as { pattern?: unknown }).pattern
      if (typeof pattern === 'string') map[part] = pattern
      else if (Array.isArray(pattern) && pattern.length > 0) {
        map[part] = String(pattern[0])
      }
    }
  }
  return map
}

function generateTrack(
  station: DjStation,
  index: number,
  baseSeed: number,
  prevTrack?: DjTrack
): DjTrack {
  const arcStageIndex = (index - 1) % station.arc.length
  const stage = station.arc[arcStageIndex] ?? station.arc[0]
  if (stage === undefined) {
    throw new Error(`Station ${station.id} has an empty journey arc`)
  }
  const trackSeed = `${baseSeed}-${station.id}-track-${index}`
  const h = hashInt(trackSeed)
  const style = stage.styles[h % stage.styles.length] ?? 'nightdrive'
  const rigId = stage.rigs[(h >>> 4) % stage.rigs.length] ?? 'nightdrive'
  const form = FORMS_CYCLE[(h >>> 8) % FORMS_CYCLE.length] ?? 'progressive'
  const rawKey = HARMONIC_KEYS[(h >>> 12) % HARMONIC_KEYS.length] ?? 'A minor'
  const keyRelation =
    prevTrack === undefined
      ? 'Opening Key'
      : prevTrack.key === rawKey
        ? 'Same Key'
        : (KEY_RELATIONS[(h >>> 16) % KEY_RELATIONS.length] ?? '+5th Lift')
  const transitionStyle =
    TRANSITION_CYCLE[(h >>> 20) % TRANSITION_CYCLE.length] ?? 'riser-drop'

  // Clamp tempo jump to +/-8 BPM from the previous track for smooth DJ mixing.
  const desiredTempo = stage.targetBpm + ((h >>> 24) % 7) - 3
  const tempo =
    prevTrack === undefined
      ? desiredTempo
      : Math.max(
          prevTrack.tempo - 8,
          Math.min(prevTrack.tempo + 8, desiredTempo)
        )

  // TODO(dj-merge): Replace local generation with `@heygrady/tone-session/dj` `createDj`.
  const { sheet } = assembleSongWithMotifs(
    library,
    {
      style,
      form,
      tempo,
      key: rawKey,
      name: `dj-${station.id}-${index}`,
    },
    trackSeed
  )

  return {
    index,
    seed: trackSeed,
    sheet,
    style,
    form,
    rigId,
    key: sheet.key,
    tempo: sheet.tempo,
    keyRelation,
    bpmDelta: prevTrack === undefined ? 0 : sheet.tempo - prevTrack.tempo,
    transitionStyle,
    arcStageIndex,
    sections: buildSectionSpans(sheet),
    activePatterns: extractActivePatterns(sheet),
  }
}

export interface LocalDjController {
  readonly snapshot: () => DjSnapshot
  readonly onBar: (bar: number) => DjSnapshot
  readonly skipNext: () => DjSnapshot
  readonly setStation: (id: DjStationId) => DjSnapshot
  readonly setBarsPerTrack: (bars: number) => DjSnapshot
}

/**
 * Standalone DJ adapter used by `apps/studio` while `@heygrady/tone-session/dj`
 * lands in parallel.
 *
 * TODO(dj-merge): Swap internal state to `@heygrady/tone-session/dj` `createDj`.
 */
export function createLocalDj(
  initialStationId: DjStationId = 'synthwave-fm',
  seed = Math.floor(Date.now() % 100_000),
  initialBarsPerTrack = 48
): LocalDjController {
  const resolvedStation =
    DJ_STATIONS.find((item) => item.id === initialStationId) ?? DJ_STATIONS[0]
  if (resolvedStation === undefined) {
    throw new Error('No DJ stations configured')
  }
  let station: DjStation = resolvedStation
  let barsPerTrack = initialBarsPerTrack
  let trackCounter = 1
  let current = generateTrack(station, trackCounter++, seed)
  let next = generateTrack(station, trackCounter++, seed, current)
  let trackStartBar = 0
  let lastGlobalBar = 0
  let history: DjTrack[] = []

  const advanceTrack = (atBar: number) => {
    history = [current, ...history].slice(0, 8)
    current = next
    next = generateTrack(station, trackCounter++, seed, current)
    trackStartBar = atBar
  }

  const buildSnapshot = (): DjSnapshot => {
    const barInTrack = Math.max(0, lastGlobalBar - trackStartBar)
    const barsToTransition = Math.max(0, barsPerTrack - barInTrack)
    return {
      station,
      barsPerTrack,
      barInTrack,
      totalBars: lastGlobalBar,
      barsToTransition,
      inTransitionZone: barsToTransition <= 4,
      current,
      next,
      history,
    }
  }

  return {
    snapshot: buildSnapshot,
    onBar(bar: number) {
      lastGlobalBar = Math.max(0, bar)
      if (lastGlobalBar - trackStartBar >= barsPerTrack) {
        advanceTrack(lastGlobalBar)
      }
      return buildSnapshot()
    },
    skipNext() {
      advanceTrack(lastGlobalBar)
      return buildSnapshot()
    },
    setStation(id: DjStationId) {
      const found = DJ_STATIONS.find((item) => item.id === id)
      if (found === undefined || found.id === station.id) {
        return buildSnapshot()
      }
      station = found
      next = generateTrack(station, trackCounter++, seed, current)
      advanceTrack(lastGlobalBar)
      return buildSnapshot()
    },
    setBarsPerTrack(bars: number) {
      barsPerTrack = bars
      return buildSnapshot()
    },
  }
}

export function loadTelemetryEvents(): DjTelemetryEvent[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(TELEMETRY_STORAGE_KEY)
    if (raw === null) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as DjTelemetryEvent[]) : []
  } catch {
    return []
  }
}

export function saveTelemetryEvent(
  event: DjTelemetryEvent
): DjTelemetryEvent[] {
  const updated = [event, ...loadTelemetryEvents()].slice(0, 200)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        TELEMETRY_STORAGE_KEY,
        JSON.stringify(updated)
      )
    } catch {
      // Storage full or unavailable; keep in-memory state working.
    }
  }
  return updated
}

export function formatTelemetryJsonl(
  events: readonly DjTelemetryEvent[]
): string {
  return events.map((event) => JSON.stringify(event)).join('\n')
}
