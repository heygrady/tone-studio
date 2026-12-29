import type { Rig, SoundMoods } from '@heygrady/tone-session'
import {
  createDj,
  createTelemetryEvent,
  DJ_STATION_IDS,
  type DjRigId,
  type DjSnapshot as EngineSnapshot,
  type DjStation as EngineStation,
  type DjStationId,
  type DjTelemetryEvent as EngineTelemetryEvent,
  type DjTrack as EngineTrack,
  type DjTransitionStyle,
  DJ_STATIONS as SESSION_DJ_STATIONS,
} from '@heygrady/tone-session/dj'
import { getRigById } from '@heygrady/tone-session/rigs'
import type {
  FormName,
  SectionMoment,
  SongSheet,
  StyleName,
} from '@heygrady/tone-song'

export type { DjRigId, DjStationId, DjTransitionStyle }

export interface DjJourneyStage {
  readonly id: string
  readonly label: string
  readonly moods: SoundMoods
  readonly targetBpm: number
}

export interface DjStation {
  readonly id: DjStationId
  readonly label: string
  readonly shortLabel: string
  readonly tagline: string
  readonly baseTempo: number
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

const SHORT_LABELS: Readonly<Record<DjStationId, string>> = {
  'synthwave-fm': 'Synthwave FM',
  'nightdrive-radio': 'Night Drive',
  'tron-grid': 'Tron Grid',
  'outrun-arcade': 'Outrun',
  'deep-space': 'Deep Space',
  'solar-flare': 'Solar Flare',
  'forge-dark': 'Forge Dark',
  'french-disco': 'French Disco',
  'space-prog': 'Space Prog',
}

function toUiStation(station: EngineStation): DjStation {
  return {
    id: station.id,
    label: station.name,
    shortLabel: SHORT_LABELS[station.id],
    tagline: station.description,
    baseTempo: station.baseTempo,
    arc: station.arc.map((step) => ({
      id: step.id,
      label: step.label,
      moods: {
        energy: step.moods.energy ?? 0.6,
        brightness: step.moods.brightness ?? 0.55,
        space: step.moods.space ?? 0.65,
      },
      targetBpm: Math.max(
        station.tempoRange[0],
        Math.min(station.tempoRange[1], station.baseTempo + step.tempoOffset)
      ),
    })),
  }
}

export const DJ_STATIONS: readonly DjStation[] = DJ_STATION_IDS.map((id) =>
  toUiStation(SESSION_DJ_STATIONS[id])
)

export function getRig(id: DjRigId): Rig {
  return getRigById(id)
}

export interface DjSectionSpan {
  readonly name: string
  readonly role: string
  readonly moment?: SectionMoment | undefined
  readonly startBar: number
  readonly bars: number
}

export interface DjTrack {
  readonly index: number
  readonly seed: string
  readonly stationId: DjStationId
  readonly sheet: SongSheet
  readonly style: StyleName
  readonly form: FormName
  readonly rigId: DjRigId
  readonly key: string
  readonly camelot: string
  readonly tempo: number
  readonly keyRelation: string
  readonly bpmDelta: number
  readonly transitionStyle: DjTransitionStyle
  readonly targetBars?: number | undefined
  readonly arcStageIndex: number
  readonly sections: readonly DjSectionSpan[]
  readonly activePatterns: Readonly<Record<string, string>>
}

export interface DjSnapshot {
  readonly raw: EngineSnapshot
  readonly station: DjStation
  readonly autoRotate: EngineSnapshot['autoRotate']
  readonly barsPerTrack: number
  readonly trackBars: number
  readonly barInTrack: number
  readonly totalBars: number
  readonly transitionStartBar: number
  readonly transitionEndBar: number
  readonly barsToTransition: number
  readonly inTransitionZone: boolean
  readonly current: DjTrack
  readonly next: DjTrack
  readonly history: EngineSnapshot['history']
}

export interface DjTelemetryEvent {
  readonly id: string
  readonly at: string
  readonly kind: 'sounds-bad' | 'sounds-good'
  readonly tags: readonly DjTelemetryTag[]
  readonly note?: string | undefined
  readonly replayCommand: string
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
  readonly payload: EngineTelemetryEvent
}

const TELEMETRY_STORAGE_KEY = 'tone-studio.dj-telemetry.v1'

function buildSectionSpans(sheet: SongSheet): readonly DjSectionSpan[] {
  let cursor = 0
  return sheet.sections.map((section) => {
    const bars = section.bars
    const span: DjSectionSpan = {
      name: section.name,
      role: section.role ?? section.name,
      ...(section.moment !== undefined && { moment: section.moment }),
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
    } else if (typeof layer === 'object') {
      const patterns =
        'patterns' in layer
          ? (layer as { patterns?: unknown }).patterns
          : 'pattern' in layer
            ? (layer as { pattern?: unknown }).pattern
            : undefined
      if (typeof patterns === 'string') map[part] = patterns
      else if (Array.isArray(patterns) && patterns.length > 0) {
        map[part] = String(patterns[0])
      }
    }
  }
  return map
}

function toUiTrack(track: EngineTrack, station: EngineStation): DjTrack {
  const trackStation = SESSION_DJ_STATIONS[track.stationId] ?? station
  const arcIndex = trackStation.arc.findIndex(
    (step) => step.id === track.arcStep.id
  )
  return {
    index: track.index,
    seed: track.seed,
    stationId: track.stationId,
    sheet: track.sheet,
    style: track.style,
    form: track.form,
    rigId: track.rigId,
    key: track.key,
    camelot: track.camelot,
    tempo: track.tempo,
    keyRelation: track.relation,
    bpmDelta: track.tempoDelta,
    transitionStyle: track.transitionStyle,
    ...(track.targetBars !== undefined && { targetBars: track.targetBars }),
    arcStageIndex: arcIndex >= 0 ? arcIndex : 0,
    sections: buildSectionSpans(track.sheet),
    activePatterns: extractActivePatterns(track.sheet),
  }
}

export function toUiSnapshot(snap: EngineSnapshot): DjSnapshot {
  const sectionSum = snap.current.sheet.sections.reduce(
    (sum, s) => sum + s.bars,
    0
  )
  const trackBars = Math.max(
    1,
    sectionSum > 0 ? sectionSum : (snap.current.targetBars ?? snap.barsPerTrack)
  )
  const overlapBars = Math.min(4, trackBars)
  const rawCueOut = snap.current.sheet.cueSheet?.mixOutStartBar
  const minStart = Math.max(4, trackBars - 16)
  const maxStart = Math.max(0, trackBars - overlapBars)
  const transitionStartBar =
    rawCueOut !== undefined
      ? Math.max(minStart, Math.min(maxStart, rawCueOut))
      : maxStart
  const transitionEndBar = Math.min(trackBars, transitionStartBar + overlapBars)
  const barsToTransition = Math.max(
    0,
    transitionStartBar - snap.trackBarsPlayed
  )
  const inTransitionZone = snap.trackBarsPlayed >= transitionStartBar

  return {
    raw: snap,
    station: toUiStation(snap.station),
    autoRotate: snap.autoRotate,
    barsPerTrack: snap.barsPerTrack,
    trackBars,
    barInTrack: snap.trackBarsPlayed,
    totalBars: snap.bar,
    transitionStartBar,
    transitionEndBar,
    barsToTransition,
    inTransitionZone,
    current: toUiTrack(snap.current, snap.station),
    next: toUiTrack(snap.next, snap.station),
    history: snap.history,
  }
}

export function buildTelemetryEvent(
  raw: EngineSnapshot,
  payload: EngineTelemetryEvent,
  tags: readonly DjTelemetryTag[],
  note: string
): DjTelemetryEvent {
  const baseSeed = raw.current.seed.replace(/-track-\d+$/, '')
  const replayCommand = `yarn calibrate:replay --station ${raw.current.stationId} --seed ${baseSeed} --track ${raw.current.index} --bar ${raw.trackBarsPlayed}`
  return {
    id: payload.id,
    at: payload.at,
    kind: payload.kind,
    tags,
    ...(note.length > 0 && { note }),
    replayCommand,
    track: {
      index: raw.current.index,
      name: raw.current.sheet.name,
      seed: raw.current.seed,
      style: raw.current.style,
      form: raw.current.form,
      key: raw.current.key,
      tempo: raw.current.tempo,
      rig: raw.current.rigId,
      transitionStyle: raw.current.transitionStyle,
    },
    payload,
  }
}

export interface LiveDjController {
  readonly snapshot: () => DjSnapshot
  readonly onBar: (bar: number) => DjSnapshot
  readonly skipNext: () => DjSnapshot
  readonly setStation: (id: DjStationId) => DjSnapshot
  readonly setAutoRotate: (enabled: boolean, everyTracks?: number) => DjSnapshot
  readonly setBarsPerTrack: (bars: number) => DjSnapshot
  readonly targetMoods: () => SoundMoods
  readonly recordTelemetry: (
    tags: readonly DjTelemetryTag[],
    note: string,
    liveState?: Readonly<Record<string, unknown>>
  ) => DjTelemetryEvent
}

/** Studio adapter backed by `@heygrady/tone-session/dj`. */
export function createLiveDj(
  initialStationId: DjStationId = 'synthwave-fm',
  seed: string | number = `radio-${Math.floor(Date.now() % 100_000)}`,
  initialBarsPerTrack = 48
): LiveDjController {
  const dj = createDj({
    station: initialStationId,
    seed,
    barsPerTrack: initialBarsPerTrack,
    autoRotate: { enabled: true, everyTracks: 3 },
  })

  return {
    snapshot: () => toUiSnapshot(dj.snapshot()),
    onBar: (bar) => {
      dj.onBar(bar)
      return toUiSnapshot(dj.snapshot())
    },
    skipNext: () => toUiSnapshot(dj.skipNext()),
    setStation: (id) => {
      dj.setStation(id)
      // Immediately promote Deck B when user clicks a new station pill so the
      // new station's sound enters on the next phrase boundary.
      return toUiSnapshot(dj.skipNext())
    },
    setAutoRotate: (enabled, everyTracks) =>
      toUiSnapshot(dj.setAutoRotate(enabled, everyTracks)),
    setBarsPerTrack: (bars) => toUiSnapshot(dj.setBarsPerTrack(bars)),
    targetMoods: () => {
      const m = dj.targetMoods()
      return {
        energy: m.energy ?? 0.6,
        brightness: m.brightness ?? 0.55,
        space: m.space ?? 0.65,
      }
    },
    recordTelemetry: (tags, note, liveState) => {
      const raw = dj.snapshot()
      const payload = createTelemetryEvent(raw, {
        kind: 'sounds-bad',
        ...(tags.length > 0 && { tag: tags.join(',') }),
        ...(note.length > 0 && { note }),
        ...(typeof window !== 'undefined' && { url: window.location.href }),
        ...(liveState !== undefined && { liveState }),
      })
      const baseSeed = raw.current.seed.replace(/-track-\d+$/, '')
      const replayCommand = `yarn calibrate:replay --station ${raw.current.stationId} --seed ${baseSeed} --track ${raw.current.index} --bar ${raw.trackBarsPlayed}`
      return {
        id: payload.id,
        at: payload.at,
        kind: payload.kind,
        tags,
        ...(note.length > 0 && { note }),
        replayCommand,
        track: {
          index: raw.current.index,
          name: raw.current.sheet.name,
          seed: raw.current.seed,
          style: raw.current.style,
          form: raw.current.form,
          key: raw.current.key,
          tempo: raw.current.tempo,
          rig: raw.current.rigId,
          transitionStyle: raw.current.transitionStyle,
        },
        payload,
      }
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
    try {
      void fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(event.payload),
      }).catch(() => {
        // Ignore when running outside Vite dev server (e.g. static build).
      })
    } catch {
      // Ignore fetch errors in non-browser/restricted environments.
    }
  }
  return updated
}

export function formatTelemetryJsonl(
  events: readonly DjTelemetryEvent[]
): string {
  return events.map((event) => JSON.stringify(event.payload)).join('\n')
}
